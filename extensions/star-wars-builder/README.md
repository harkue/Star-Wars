# Cocos 编辑器扩展：一键搭建

> 关联：`assets/scripts/README.md`（手动搭建流程）
> 目标：把「手动创建 8 个界面层 + 20 个节点 + 9 个预制体 + 绑定 15 个组件属性」
> 压缩为「点一次菜单」。

## 1. 安装

把 `extensions/star-wars-builder/` 整个目录复制到项目的 `extensions/` 下：

```
Star-Wars/
├── assets/
└── extensions/
    └── star-wars-builder/
        ├── package.json
        ├── main.js       扩展主进程（编排流程）
        └── scene.js      场景脚本（实际创建节点，可 require('cc')）
```

Cocos Creator 3.x 会自动加载 `extensions/` 下的扩展，重启编辑器或等待热重载后生效。

## 2. 使用

编辑器菜单栏出现 **「星际大战」**：

| 菜单项 | 作用 |
| --- | --- |
| 创建主场景 | 生成 `assets/scenes/Main.scene`，含 8 个界面层、战斗层子节点、音频源，并自动挂组件与绑定属性 |
| 创建预制体 | 生成 9 个预制体到 `assets/resources/prefabs/` |
| 一键搭建全部 | 先预制体后场景 |

## 3. 创建的内容

### 主场景结构

```
Canvas                     ← 挂 GameApp + InputController
├── MainMenuLayer          ← 挂 MainMenuView
├── StageMapLayer
├── ShipyardLayer          ← 挂 ShipyardView
│   ├── FormationSlot_Left   ← V5.0 B2 三舰位编队槽（左/中/右，绑定 formationSlots）
│   ├── FormationSlot_Center
│   └── FormationSlot_Right
├── StageBriefingLayer     ← 挂 StageBriefingView
├── SignInLayer            ← 挂 SignInView
├── CollectionLayer        ← 挂 CollectionView
├── BattleLayer            ← 挂 BattleView + HudView
│   ├── ParallaxLayer_01
│   ├── ParallaxLayer_02
│   ├── ParallaxLayer_03
│   ├── EnemyRoot
│   ├── BulletRoot
│   ├── PickupRoot
│   ├── PlayerNode
│   ├── TargetUnitNode
│   └── DecoyRoot          ← V5.0 B3：诱饵节点（绑定 decoyTemplate）
├── ResultLayer            ← 挂 ResultView
└── AudioSources
    ├── BgmSource          ← 挂 cc.AudioSource
    ├── SfxSource          ← 挂 cc.AudioSource
    └── EngineSource       ← 挂 cc.AudioSource
```

### 自动绑定的组件属性

| 组件 | 属性 | 指向节点 |
| --- | --- | --- |
| `GameApp` | `mainMenuView` | MainMenuLayer |
| `GameApp` | `shipyardView` | ShipyardLayer |
| `GameApp` | `briefingView` | StageBriefingLayer |
| `GameApp` | `battleView` | BattleLayer |
| `GameApp` | `resultView` | ResultLayer |
| `BattleView` | `enemyTemplate` | EnemyRoot |
| `BattleView` | `playerBulletTemplate` | BulletRoot |
| `BattleView` | `pickupTemplate` | PickupRoot |
| `BattleView` | `playerNode` | PlayerNode |
| `BattleView` | `targetUnitNode` | TargetUnitNode |

### 预制体

| 预制体 | 尺寸 | 挂载组件 |
| --- | --- | --- |
| EnemyTemplate | 192×192 | — |
| PlayerBulletTemplate | 32×64 | — |
| EnemyBulletTemplate | 48×48 | — |
| PickupTemplate | 64×64 | — |
| ShipyardItemTemplate | 320×180 | ShipyardItem |
| StarItemTemplate | 96×96 | StarItem |
| SignInCellTemplate | 120×120 | SignInCell |
| DailyTaskTemplate | 640×140 | DailyTaskItem |
| CollectionEntryTemplate | 200×260 | CollectionEntry |

## 4. 实现机制

Cocos Creator 3.3+ 的**场景脚本**机制：

- `package.json` 的 `contributions.scene` 声明 `scene.js`
- `scene.js` 与项目脚本同环境，**可以 `require('cc')`**，因此能直接 `new Node()` / `addComponent()`
- 扩展主进程通过 `Editor.Message.request('scene', 'execute-scene-script', { name, method, args })` 调度
- IPC 只能传纯 JSON，因此节点以 **uuid 字符串**在两侧传递

主进程**不能** `require('cc')`（编辑器扩展运行在 Node 环境，无引擎模块），所有场景操作必须经由 `scene.js`。

## 5. 已知限制

| 限制 | 说明 |
| --- | --- |
| 需在编辑器内验证 | 本扩展无法在纯 Node 环境运行，静态结构由 `tests/extension.test.ts` 校验（8 项），实际行为需在编辑器中确认 |
| 预制体保存 | `save-prefab` 的资产写入路径在不同 Cocos 版本略有差异，若报错请改用编辑器内「另存为预制体」 |
| UI 布局 | 扩展只创建**节点结构**与组件绑定，不生成具体的 UIText/Label/Button 子节点 —— 这些需要按设计稿在编辑器里补，或用纯色块占位先跑通流程 |
| 资源引用 | 节点上的 Sprite 贴图不会自动绑定，需手动拖 `assets/resources/` 下的对应资源 |

## 6. 若扩展不可用

扩展只是省事工具，不是必需品。按 `assets/scripts/README.md` 的
「场景搭建步骤」与「组件属性绑定」两张表手动搭建同样可以完成，
两者产出的结果应当一致。
