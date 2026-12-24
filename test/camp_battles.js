// 征战每种战斗都真打一局（AI 对 AI），检查牌组与加成参数不出错
const fs=require('fs'),path=require('path');
const rd=f=>fs.readFileSync(path.join(__dirname,'../src/'+f),'utf8');
fs.writeFileSync('/tmp/campb_run.js', rd('data_sg.js')+'\n'+rd('engine.js').replace("if (typeof module !== 'undefined') module.exports = { Game, AI };","")+'\n'+rd('chal_sg.js')+'\n'+rd('camp_sg.js')+'\n'+rd('famed_sg.js')+'\n'+rd('camp4_sg.js')+'\n'+rd('hist_sg.js')+'\n'+rd('city5_sg.js')+'\n'+rd('story_sg.js')+'\n'+rd('mini_sg.js')+'\n'+rd('lite_sg.js')+'\n'+rd('lore_sg.js')+`
;(async()=>{
 let n=0, err=0, w=0;
 for(const fac of PLAYABLE_FACTIONS) for(const SC of SCENARIOS){
  const st=campNew(fac,'normal',SC.id); st.gens=Object.keys(GEN_PERK); campMyUnits(st)[0].gens=['吕布','孟获','陈宫','张辽']; campMyUnits(st)[0].hp=2; st.siege.c01={uid:campMyUnits(st)[0].id,n:2}; st.tech={drill:2,bow:1,scout:2,art:2}; st.flags.chitu=1; st.buff={t:'x',me:{startW:['frost']}};
  st.owner.c05='wei'; st.builds.c01={wall:2};
  const list=[];
  for(const c of CHAL) if(SC.id==='s190'||Math.random()<0.25) list.push(['attack',c.id]);
  for(const f in CAPITALS) if(f!==fac) list.push(['attack',CAPITALS[f].id]);
  const ru=st.units.find(u=>u.side!=='me'); list.push(['defense','c01',ru.side,ru.id],['rebel','c01'],['duel',null,'赵云'],['duel',null,'太史慈']);
  for(const [k,id,by,ruid] of list){
   try{
    const B=campBattle(st,k,id,by,k==='attack'?campMyUnits(st)[0].id:k==='defense'?ruid:undefined); if(k==='attack') campNight(st,B); const d0=defaultDeck(fac);
    const S=Game.create(d0,JSON.parse(JSON.stringify(B.deck))); S.aiLevel='easy'; S.mods=JSON.parse(JSON.stringify(B.mods)); S.persona=[null,B.persona||{}]; S.assumed=[null,null];
    const g=new Game(S,[AI,AI],{}); await g.start(); n++; if(S.winner===0) w++;
    if(!B.title||!B.rules) throw new Error('no title');
   }catch(e){ err++; console.log('ERR',fac,k,id,by,e.message); }
  }
 }
 console.log('camp battles',n,'errors',err,'p0 wins',w);
 if(err) process.exit(1);
})();`);
