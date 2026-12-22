// 南蛮机制 + 新主公技能的单元测试
const fs=require('fs'),path=require('path');
const rd=f=>fs.readFileSync(path.join(__dirname,'../src/'+f),'utf8');
fs.writeFileSync('/tmp/man_run.js', rd('data_sg.js')+'\n'+rd('engine.js')+`
;(async()=>{
 let ok=0, bad=0; const T=(name,cond)=>{ if(cond){ok++;} else {bad++; console.log('FAIL',name);} };
 const byName=(n,f)=>CARDS.find(c=>c.name===n&&(!f||c.faction===f)&&c.copies>0);
 function mk(f0,l0,f1,l1){ const d0=defaultDeck(f0), d1=defaultDeck(f1); d0.leader=l0; d1.leader=l1; const st=Game.create(d0,d1); const g=new Game(st,[AI,AI],{sim:true}); return g; }
 const give=(g,i,n,f)=>{ const c=mkCard(byName(n,f)); c.own=i; g.P(i).hand.push(c); return c; };
 // 变身：驯兽蛮兵 + 木鹿驱兽
 { const g=mk('man','man_menghuo','wei','wei_caocao'); const a=give(g,0,'驯兽蛮兵'); await g.playCard(0,a.uid,{row:'melee'}); T('berserk base 2', a.cur===2);
   const b=mkCard(CARD_BY_ID.sp_beast); g.P(0).hand.push(b); await g.playCard(0,b.uid,{row:'melee'}); T('transform to 战象 8', a.name==='战象'&&a.cur===8);
   const c=give(g,0,'驯兽蛮兵'); await g.playCard(0,c.uid,{row:'melee'}); T('later berserk transforms', c.name==='战象'); }
 // 木鹿大王单位驱兽
 { const g=mk('man','man_menghuo','wei','wei_caocao'); const a=give(g,0,'驯兽蛮兵'); await g.playCard(0,a.uid,{row:'melee'}); const m=give(g,0,'木鹿大王'); await g.playCard(0,m.uid,{row:'melee'}); T('木鹿大王 transforms row', a.name==='战象'); }
 // 复仇：火攻烧掉兀突骨 → 藤甲军
 { const g=mk('man','man_menghuo','wei','wei_caocao'); const w=give(g,0,'兀突骨'); await g.playCard(0,w.uid,{row:'melee'}); const sc=mkCard(CARD_BY_ID.sp_scorch); g.P(1).hand.push(sc); await g.playCard(1,sc.uid,{});
   T('avenger summons on scorch', g.P(0).rows.melee.some(c=>c.name==='藤甲军')&&g.P(0).grave.some(c=>c.name==='兀突骨')); }
 // 复仇：局末离场 → 藤甲军留到下一局
 { const g=mk('man','man_menghuo','wei','wei_caocao'); const w=give(g,0,'兀突骨'); await g.playCard(0,w.uid,{row:'melee'}); g.P(0).passed=true; g.P(1).passed=true; await g.endRound();
   T('avenger summons at round end', g.P(0).rows.melee.length===1&&g.P(0).rows.melee[0].name==='藤甲军'); }
 // 南中瘴气
 { const g=mk('man','man_menghuo','wei','wei_caocao'); const s=mkCard(CARD_BY_ID.sp_storm); g.P(0).hand.push(s); await g.playCard(0,s.uid,{}); T('storm 2 rows', g.s.weather.ranged&&g.s.weather.siege&&!g.s.weather.melee);
   const cl=mkCard(CARD_BY_ID.sp_clear); g.P(1).hand.push(cl); await g.playCard(1,cl.uid,{}); T('clear storm, card to grave', !g.s.weather.ranged && g.P(0).grave.some(c=>c.sp==='storm')); }
 // 七擒七纵：第三局复活 2 个
 { const g=mk('man','man_menghuo','wei','wei_caocao'); for(const n of ['山洞刀手','藤甲兵','董荼那']){ const c=mkCard(byName(n)); c.own=0; g.P(0).grave.push(c);} g.s.round=2; g.P(0).lives=1; g.P(1).lives=1; g.s.players[0].passed=g.s.players[1].passed=true;
   g.P(0).rows.melee.push(Object.assign(mkCard(byName('山洞刀手')),{own:0})); // 让我方赢第二局
   g.P(0).lives=2; g.P(1).lives=2; await g.endRound(); const n=ROWS.reduce((t,r)=>t+g.P(0).rows[r].length,0); T('revive3 brings 2 units', g.s.round===3 && n===2); }
 // 祝融被动：天时减半
 { const g=mk('man','man_zhurong','wei','wei_caocao'); const a=give(g,0,'金环三结'); await g.playCard(0,a.uid,{row:'ranged'}); g.s.weather.ranged=true; g.calc(); T('halfW 8->4', a.cur===4);
   const g2=mk('man','man_zhurong','wei','wei_simayi'); const b=give(g2,0,'金环三结'); await g2.playCard(0,b.uid,{row:'ranged'}); g2.s.weather.ranged=true; g2.calc(); T('halfW blocked by 司马懿', b.cur===1); }
 // 王允：诈降翻倍
 { const g=mk('qun','qun_wangyun','wei','wei_caocao'); const sp=give(g,1,'于禁'); await g.playCard(1,sp.uid,{row:'melee'}); g.calc(); T('spy2 doubles 9->18', sp.cur===18); }
 // 孙策：多抽 1 张
 { const g=mk('wu','wu_sunce','wei','wei_caocao'); g.ctrls=[{...AI},{...AI}]; await (async()=>{ for (const i of [0,1]) g.draw(i,10+(g.passiveOn(i,'draw1')?1:0)); })(); T('draw1 11 cards', g.P(0).hand.length===11&&g.P(1).hand.length===10); }
 // 孙坚 / 姜维 烧排
 { const g=mk('wu','wu_sunjian','wei','wei_caocao'); for(const n of ['乐进','虎豹骑']){ const c=mkCard(byName(n)); c.own=1; g.P(1).rows.melee.push(c);} g.calc(); g.P(1).rows.melee[1].str=5; g.calc(); T('scorchM usable', g.canUseLeader(0)); await g.useLeader(0); T('scorchM kills 乐进 6', !g.P(1).rows.melee.some(c=>c.name==='乐进')); }
 { const g=mk('shu','shu_jiangwei','wei','wei_caocao'); T('scorchS not usable empty', !g.canUseLeader(0)); }
 // 黄月英 攻城擂鼓
 { const g=mk('shu','shu_yueying','wei','wei_caocao'); T('hornS usable', g.canUseLeader(0)); await g.useLeader(0); T('hornS set', !!g.P(0).horns.siege); }
 // 袁绍 任选天时 / 朵思 瘴气 / 孟节 清天时
 { const g=mk('qun','qun_yuanshao','wei','wei_caocao'); T('anyW usable', g.canUseLeader(0)); await g.useLeader(0); T('anyW plays a weather', ROWS.some(r=>g.s.weather[r])); }
 { const g=mk('man','man_duosi','wei','wei_caocao'); T('wStorm usable', g.canUseLeader(0)); await g.useLeader(0); T('wStorm', g.s.weather.ranged&&g.s.weather.siege); }
 { const g=mk('man','man_mengjie','wei','wei_caocao'); T('clearW not usable', !g.canUseLeader(0)); g.s.weather.melee=true; T('clearW usable', g.canUseLeader(0)); await g.useLeader(0); T('clearW clears', !g.s.weather.melee); }
 // 曹植 弃 2 选 1
 { const g=mk('wei','wei_caozhi','shu','shu_liubei'); g.draw(0,10); const h=g.P(0).hand.length, dk=g.P(0).deck.length; await g.useLeader(0); T('discard2 hand -1', g.P(0).hand.length===h-1 && g.P(0).deck.length===dk-1 && g.P(0).grave.length===2); }
 // 曹丕 看手牌
 { const g=mk('wei','wei_caopi','shu','shu_liubei'); g.draw(1,10); let seen=null; g.sim=false; g.h={reveal:async(c)=>{seen=c;}}; await g.useLeader(0); T('peek3 reveals 3', seen&&seen.length===3); }
 // 孟获 洗回弃牌堆
 { const g=mk('man','man_menghuo','wei','wei_caocao'); const a=g.P(0).deck.pop(); g.P(0).grave.push(a); const b=g.P(1).deck.pop(); g.P(1).grave.push(b); const n0=g.P(0).deck.length, n1=g.P(1).deck.length; await g.useLeader(0); T('reshuffle', g.P(0).grave.length===0&&g.P(1).grave.length===0&&g.P(0).deck.length===n0+1&&g.P(1).deck.length===n1+1); }
 // token 不进牌池
 T('tokens hidden from pool', !cardPool('man').some(c=>c.token));
 console.log('man tests ok', ok, 'fail', bad); if(bad) process.exit(1);
})().catch(e=>{console.error(e);process.exit(1)});`);
