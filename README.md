# 逐鹿 · 三国昆特牌

三国题材的卡牌对决，规则沿用《巫师 3》里的昆特牌（三局两胜、三排兵种、天时、名将、诈降……），题材、卡牌、立绘和配音全部原创重做。整个游戏打包成**一个 HTML 文件**，下载后用浏览器直接打开就能玩，离线可用。

**在线游玩**：开启 GitHub Pages（Settings → Pages → Branch: `main` / root）后访问 `https://<用户名>.github.io/zhulu/web/`。

![主菜单](docs/menu.png) ![点将出征](docs/setup-nanman.png) ![征战地图](docs/campaign-map.png)

## 玩法

- **开始对战**：魏 / 蜀 / 吴 / 群雄 / 南蛮五个阵营，各有被动、4 位主公和 2 套现成套路；对手 AI 有新手 / 普通 / 困难三档（不看你的手牌，靠推测和推演出牌）。
- **南蛮**（对应原版史凯利杰）：第三局复活阵亡单位（七擒七纵）、驯兽蛮兵遇「木鹿驱兽」变战象、兀突骨倒下召唤藤甲军（复仇）、新天时「南中瘴气」同时压远程和攻城。
- **逐鹿天下**：回合制征战，四季为一年（190 年起，220 年为限）。从都城（邺城、成都、建业、长安、建宁）起兵，每回合收金、粮、名望；用政令修市集/粮仓/城墙/书院、推行军略（练兵、强弩、器械、屯田、斥候、兵法、将台），或调度（犒赏三军、征发、购粮）；每回合出征一座接壤的城。20 座城各有守将、专属牌组和特殊规则，打下后可招降、斩首或释放守将，招降的名将编入军团，各带一个战斗加成。四方诸侯会吞并中立城、互相攻伐、来打你的边城（守城战或弃城）。约 30 个典故与随机事件（桃园结义、煮酒论英雄、献帝东迁、赤兔马、黄巾余党……）。攻破其余四国都城即天下归一，按仁义/霸道给结局称号与年表。
- **新手教程**：8 课「经典战役」（桃园结义、长坂坡、群英会、借东风、赤壁、黄巾之乱、挟天子、七擒孟获），覆盖全部规则。
- **组建牌组**：单位至少 22 张、计策最多 10 张，可一键套用现成套路。
- 操作：点牌再点排，或把手牌直接往上拖到发光的排；只有一个去处的牌再点一次就打出。

## 美术与声音

- 117 张水墨卡面（66 位人物 + 兵种 + 器械 + 计策）由 `art/portraits.js` 程序化生成 SVG，再用 Chrome 渲染成 WebP 内嵌。
- 68 位人物、196 句台词用 Google AI Studio 的 Gemini TTS 按人设生成，再按角色做了音色后期（`vo/tools/`）。
- 音效用 Web Audio 现场合成（`src/sfx.js`），不占文件体积。

## 目录

```
src/        源码（data_sg.js 三国数据、engine.js 规则与 AI、ui.js 界面、fx.js 特效、voice*.js 语音、sfx.js 音效、chal_sg.js 征战地图与守将、lessons_sg.js 教程）
art/        立绘生成器与渲染结果（portraits.json 内嵌进游戏）
vo/         台词表、配音包 vo_pack.json、处理脚本
test/       Node 规则 / AI 模拟和 Playwright 界面测试
web/        构建好的游戏：index.html（逐鹿）、rift-duel.html（早期的原创奇幻版）、voice-audition.html（配音试听）
```

## 构建与测试

```bash
python3 build.py                 # 生成 web/index.html 和 web/rift-duel.html
node test/sim.js && node /tmp/run_sim.js 200     # 规则引擎 AI 对打 + 卡牌守恒检查
node test/chal.js && node /tmp/chal_run.js 20    # 征战守将牌组校验 + 粗略胜率
node test/man.js && node /tmp/man_run.js         # 南蛮机制与新主公技能单元测试
node test/balance.js && node /tmp/balance_run.js 2000   # 五阵营 / 20 位主公胜率
node test/camp.js && node /tmp/camp_run.js 300 normal     # 征战整局自动模拟（节奏、经济、敌国扩张）
node test/camp_battles.js && node /tmp/campb_run.js    # 征战每种战斗真打一局
python3 test/ui_test.py          # 完整对局界面测试（需要 Playwright + Chrome）
python3 test/ui_camp.py          # 征战地图流程
```

## 说明

非商业同人作品。规则玩法参考《巫师 3：狂猎》中的昆特牌；本仓库不包含 CD PROJEKT RED 或任何商业三国游戏的美术、文字或音频素材。三国人物与典故取自《三国志》《三国演义》等公版内容。
