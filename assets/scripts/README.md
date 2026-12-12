# Cocos Creator 接入说明

> 关联：`PRD.md` §16.1 引擎选型、§16.3 目录结构
> 逻辑层（`src/`）与表现层（`assets/scripts/`）严格分离

## 1. 目录职责

```
src/                    ← 纯 TypeScript，零引擎依赖，可单元测试与数值模拟
  core/                 战斗、关卡、得分、存档
  config/               配置表加载
  platform/             平台适配层
  ui/screens.ts         界面流程状态机
  audio/manager.ts      音频逻辑（播放策略）

assets/scripts/         ← Cocos Creator 组件脚本（依赖 cc 模块）
  core/GameApp.ts       主循环：逻辑层 ↔ 引擎的唯一交汇点
  core/InputController.ts  输入采集（拖拽 / 摇杆）
  battle/BattleView.ts  战斗渲染（实体 → 节点，对象池）
  ui/HudView.ts         战斗 HUD
  ui/MainMenuView.ts    主菜单
  ui/ShipyardView.ts    舰船坞（条目组件见 ui/ShipyardItem.ts）
  ui/ResultView.ts      结算页（星级组件见 ui/StarItem.ts）
  ui/EventsView.ts      活动页（条目组件见 ui/EventItem.ts / ui/PastShopItem.ts）
  ui/StageMapView.ts    关卡地图（条目组件见 ui/StageMapItem.ts）
  ui/*Item.ts / *Cell.ts / *Entry.ts / *Star.ts
                        列表条目组件：Cocos 3.x 要求一个文件只定义一个 Component
  ui/StageBriefingView.ts 关卡准备页
  audio/CocosAudioPlayer.ts  音频播放实现
  types/cc-stub.ts      Cocos 模块类型存根（仅用于本仓库类型检查）
```

**依赖方向是单向的**：`assets/scripts/` → `src/`。`src/` 不得 import 任何 `cc` 模块，这是可测试性的前提。

## 2. 类型检查

`assets/scripts/` 依赖 Cocos 的 `cc` 模块，该模块由 Cocos Creator 编辑器提供，
**在本仓库的 Node 环境中无法类型检查**。因此拆成两个 tsconfig：

```bash
npm run typecheck          # 检查 src/ + tools/ + tests/（逻辑层）
npm run typecheck:cocos    # 用 cc 类型存根检查 assets/scripts/（无需打开编辑器）
```

Cocos Creator 编辑器本身会对 `assets/` 目录做类型检查与编译，普通脚本改动直接保存即可热重载。

## 3. 场景搭建步骤

### 3.1 入口场景 `Main.scene`

```
Main (Node)                    ← 挂 GameApp
├── Canvas
│   ├── MainMenuLayer          ← 挂 MainMenuView
│   ├── StageMapLayer
│   ├── ShipyardLayer          ← 挂 ShipyardView（挂 ShipyardItem 模板）
│   ├── StageBriefingLayer     ← 挂 StageBriefingView
│   ├── BattleLayer            ← 挂 BattleView + HudView
│   │   ├── ParallaxLayer_01
│   │   ├── ParallaxLayer_02
│   │   ├── ParallaxLayer_03
│   │   ├── EnemyRoot          ← 敌人节点池父节点
│   │   ├── BulletRoot         ← 弹幕节点池父节点
│   │   ├── PlayerNode
│   │   └── TargetUnitNode
│   └── ResultLayer            ← 挂 ResultView（挂 3 个 StarItem）
└── AudioSources
    ├── BgmSource              ← 挂 AudioSource
    ├── SfxSource              ← 挂 AudioSource
    └── EngineSource           ← 挂 AudioSource
```

### 3.2 需要在编辑器中创建的节点模板

| 模板节点 | 用途 | 组件要求 |
| --- | --- | --- |
| `enemyTemplate` | 敌舰 | Sprite + UITransform，子节点 `hp_bar` 用于血条 |
| `playerBulletTemplate` | 玩家弹幕 | Sprite + UITransform |
| `enemyBulletTemplate` | 敌方弹幕 | Sprite + UITransform |
| `pickupTemplate` | 拾取物 | Sprite + UITransform |
| `playerNode` | 玩家舰船 | Sprite，切换舰型时换贴图 |

把这些模板拖到 `BattleView` 组件的对应属性上。

### 3.3 组件属性绑定

**GameApp**
- `battleRoot` → `BattleLayer`
- `battleView` → `BattleLayer` 上的 `BattleView`
- `hudView` → `BattleLayer` 上的 `HudView`

**BattleView**
- `enemyTemplate` / `playerBulletTemplate` / `enemyBulletTemplate` / `pickupTemplate`
- `playerNode` / `targetUnitNode`
- `parallaxLayers` → 三个视差层（按远→近顺序）

**HudView**
- 进度条：`hpBar` / `shieldBar` / `energyBar` / `skillCooldownBar`
- 文本：`hpLabel` / `ammoLabel` / `scoreLabel` / `killLabel` / `grazeLabel` / `timerLabel` / `waveLabel` / `objectiveLabel`
- 节点：`skillButton` / `lowHpWarning` / `timerWarning`

**CocosAudioPlayer**
- `bgmSource` / `sfxSource` / `engineSource` → 对应的 AudioSource 组件

**InputController**
- `joystickRoot` → 摇杆 UI
- `skillButton` → 技能按钮（其 click 事件绑定到 `queueSkill()`）

## 4. 音频资源放置

音频资源放在 `assets/resources/audio/` 下，命名与 `assets/audio/LEDGER.md` 一致：

```
assets/resources/audio/
  bgm_solar_battle.ogg
  sfx_player_shot.01.ogg
  sfx_enemy_death.01.ogg
  engine_falcon_loop.ogg
```

`CocosAudioPlayer` 通过 `resources.getAllWithPath()` 加载。

## 5. 主循环时序

`GameApp.update(dt)` 的执行顺序（PRD §16.3 帧率无关）：

```
update(dt)
  ├─ accumulator += dt            累积时间
  ├─ while (accumulator >= 1/60)  固定步长补帧
  │    └─ stepLogic(1/60)
  │         ├─ InputController.sample()        采集输入
  │         ├─ StageRunner.update(dt, input)   推进战斗逻辑
  │         └─ StageRunner.activateSkill()     处理技能输入
  └─ syncRender()                 同步到显示节点
       ├─ BattleView.syncBattle(world)
       └─ HudView.updateHud(state)
```

固定步长 1/60 秒，最多补 5 步（防止卡顿后的死亡螺旋）。

## 6. 切换到微信小游戏

1. 在 `src/platform/wechat/` 已提供完整适配（登录 / 存储 / 排行 / 分享 / 支付）。
2. 在 `GameApp.createStorage()` 中已优先使用 `wx` 存储。
3. 构建时用 Cocos Creator 的「微信小游戏」构建目标，选择对应 AppID。
4. 小游戏包体限制 2MB（PRD §7.3），资源需走分包，音频建议放 CDN。

## 7. 界面组件与数据流

`GameApp` 持有 `GameSession`（纯 TS），订阅界面变化并把数据推给各组件：

```
GameSession（纯 TS）
  ├─ screens.navigate('main_menu')   → GameApp.refreshScreen()
  │     └─ session.mainMenu()  → MainMenuView.render(vm)
  ├─ screens.navigate('shipyard')    → session.shipyard() → ShipyardView.renderList(vm.ships, vm.selectedShipId)
  ├─ screens.navigate('stage_briefing') → session.briefing(id) → StageBriefingView.render(vm)
  ├─ screens.navigate('battle')      → battleView.syncBattle(world) + hudView.updateHud(state)
  └─ screens.navigate('result')      → resultView.render(vm)
```

**按钮事件绑定**（在编辑器里把 Cocos 按钮的 click 事件连到 `GameApp` 的公开方法）：

| 按钮 | 方法 | 说明 |
| --- | --- | --- |
| 主菜单「出击」 | `onOpenBriefing(stageId)` | 进入关卡准备页 |
| 主菜单「舰船坞」 | `onOpenShipyard()` | 进入舰船坞 |
| 舰船坞条目 | `onConfirmShip(shipId)` | 选中并返回 |
| 关卡准备「开始」 | `onStartBattle(stageId)` | 开战（跳过过场） |
| 结算「再来一局」 | `onRetry()` | 重打本关 |
| 设置「兑换码」 | `onOpenRedeem()` | V5.0 A2：兑换码入口并入设置界面（对齐 Web V4.1.7；主菜单不再绑定该入口） |
| 任意「返回」 | `onBackToMenu()` | 回主菜单；从兑换码页返回时回设置界面 |

**注意**：界面组件的刷新方法命名为 `render` / `renderList` 而非 `update`，
因为 `update(dt)` 是 Cocos `Component` 的生命周期方法，同名会冲突。

## 8. 表现层覆盖现状

逻辑层与组件层均已就绪；**接口一致性与按钮连线仍需在 Cocos Creator 编辑器内完成**（一键搭建扩展可生成场景骨架与组件绑定，但 UI 布局 / 贴图 / 事件连线需人工核验）：

| 界面 | 组件 | 状态 |
| --- | --- | --- |
| 星系地图 | `GameApp.renderStageMap()` + `router` 节点 | ✅ 节点化地图与关卡按钮已接线（数据来自 `computeUnlockedStages` / `config/stages.json`） |
| 图鉴 / 排行榜 / 商店 / 兑换码 | `CollectionView` / `LeaderboardView` / `ShopView` / `RedeemView` | ✅ 组件与渲染接线就绪；兑换码入口已并入设置界面（V5.0 A2）；排行榜依赖后端，离线回退本地榜 |
| 签到 / 每日挑战 / 周挑战 | `SignInView`（双模式复用） | ✅ 组件就绪，红点 / 领取 / 任务进度接线完成 |
| 节日活动 / 成就 / 通行证 | `EventsView` / `AchievementView` / `BattlePassView` | ✅ 组件就绪；活动与成就逻辑层配置驱动 |
| 无尽生存 / 弱点高亮 | `MainMenuView` 入口 / `BattleView` 程序化 Label | ✅ 逻辑与渲染就绪（V4.0 F3 / V5.0 A1），无需 Prefab 绑定 |

编辑器内需核验：各 Layer 节点布局与贴图、所有按钮事件连线到 `GameApp` 对应 `on*` 方法、场景脚本参数展开。完成后即可真机预览与微信开发者工具验收。
