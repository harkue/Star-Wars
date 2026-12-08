# 星际大战 · Star Wars

> 2D 俯视角弹幕射击游戏 · Cocos Creator 3.x + TypeScript
> 移动端 App（iOS / Android）与微信小游戏双端

一款以「太空战舰对决」为主题的弹幕射击游戏。玩家驾驶可切换型号的星舰，在太阳系到银河系的多个星域中，通过主炮与导弹歼灭外星舰队，逐层解锁更强的星舰与更远的星系。

---

## 快速开始

```bash
npm install                 # 安装依赖（仅开发工具链，游戏本体无需依赖）

npm run test                # 单元测试（415 项）
npm run typecheck           # 类型检查（逻辑层 + Cocos 层 + 工具层）
npm run validate:config     # 配置表结构与数值校验
npm run validate:assets     # 美术资源规范校验
npm run validate:paths      # 资源路径契约校验
npm run simulate            # 数值模拟（200 局胜率与时长）
npm run bench               # 性能压测（同屏 120 敌 + 300 弹）
npm run audit               # 功能与资源覆盖度盘点
```

### 浏览器试玩（无需 Cocos）

```bash
npm run build:web
cd dist-web && python3 -m http.server 8080
```

打开 `http://localhost:8080`。试玩版复用与正式版**完全相同**的逻辑层，仅渲染层换成 Canvas 2D。

**操作**：拖拽画面移动星舰 · 空格 / 右下角按钮释放技能

> 主炮垂直向上且无瞄准辅助，需要横向移动让敌人进入自己所在的列——这是弹幕射击的核心操作。

### 后端服务（可选）

```bash
npm run server               # 默认 3000 端口
npm run test:server          # 23 项接口测试
```

提供登录、排行榜、兑换码接口。默认「模拟模式」无需配置即可本地联调；设置 `WX_APPID` / `WX_SECRET` 切换为真实微信 `code2session`。

### Cocos Creator

> 工程已带 `creator: 3.8.8` 标记（根 `package.json`），可直接导入。

1. 打开 Cocos Dashboard → 项目 → 导入 → 选择本仓库根目录（识别为 3.8.8 工程）
2. 首次打开会自动生成 `library/`、`temp/`、`settings/`（已在 `.gitignore` 中，不入库）
3. 菜单「扩展 → 扩展管理器 → 项目」找到 `star-wars-builder`，点击**启用**
   （改动 `package.json` 后需**完全退出 Creator 再重开工程**；仅点“重新载入”可能不会刷新消息注册）
4. 菜单「星际大战 / 一键搭建全部」自动创建主场景（`assets/scenes/Main.scene`）与预制体
5. 按 [`assets/scripts/README.md`](assets/scripts/README.md) 的属性绑定表拖拽引用

---

## 项目结构

```
src/                    纯 TypeScript 逻辑层（零引擎依赖，跨端复用）
  core/
    battle/             战斗核心：实体、碰撞、敌机 AI、Boss 机制
    stage/              关卡运行、目标判定、扫荡、签到、每日挑战、新手引导
    ship/               改装与升级（出战编队属性合成）
    shop/               商店、皮肤、兑换码
    leaderboard/        榜单、防刷分校验、展示裁剪
    score/              得分与评星
    save/               存档与版本迁移
  config/               配置表加载与校验
  platform/             平台适配层（微信小游戏）
  ui/                   界面流程、视图模型、Cocos 契约

assets/
  resources/            正式资源（美术 89 张 / 音频 23 条），按类别分目录
  scripts/              Cocos 表现层组件
  audio/                音频授权台账与生成记录

web/                    浏览器试玩版（Canvas 2D 渲染层）
server/                 微信小游戏后端
tools/                  构建与校验工具
extensions/             Cocos 编辑器一键搭建扩展
config/                 JSON 配置表（唯一数据源）
tests/                  单元测试与浏览器端到端测试
```

**依赖方向是单向的**：`assets/scripts` → `src/`。逻辑层不引用任何引擎 API，因此可以在 Node（模拟器）与浏览器（试玩页）中跑出完全一致的行为。

---

## 核心设计

| 系统 | 说明 |
| --- | --- |
| 战斗 | 帧率无关（固定步长 1/60）、对象池化、碰撞用圆检测 + 宽容判定 |
| 主炮对位 | 垂直向上无瞄准，敌人以玩家为参照生成，走位与输出互斥 |
| 关卡目标 | 歼灭 / 护送 / 据点防守 / 限时撤离 / 穿越 五种，共享战斗系统 |
| 纵向推进 | 分段推进 + 闸门：段终点有守卫，清空才能继续 |
| 敌机行为 | 11 种独立行为（自爆 / 隐形 / 召唤 / 吞噬 / 闪现 / 冲撞 …） |
| Boss 机制 | 5 个 Boss 各自机制，阶段切换改变弹幕密度并给 1 s 无敌 |
| 改装升级 | 4 个改装位 × 8 种改装件 + 10 级升级树，属性真实影响战斗 |
| 商业化 | 星币与皮肤碎片双通道获取，避免付费墙 |
| 防刷分 | 分数不超理论上限、用时不低于理论下限、每局只取历史最优 |

完整设计见 [PRD.md](PRD.md)。

---

## 资源

| 类别 | 数量 | 来源 |
| --- | --- | --- |
| 美术 | 89 张 | AI 生成 + 后处理流水线（抠底 / 裁剪 / 规范化 / 量化） |
| 音频 | 23 条 | 程序化合成（numpy + ffmpeg），自制无授权风险 |

- 美术清单与提示词：[`assets/ART_ASSETS.md`](assets/ART_ASSETS.md)
- 美术生成记录：[`assets/ART_GENERATED.md`](assets/ART_GENERATED.md)
- 音频规格：[`assets/AUDIO_ASSETS.md`](assets/AUDIO_ASSETS.md)
- 音频授权台账：[`assets/audio/LEDGER.md`](assets/audio/LEDGER.md)
- 包体预算：[`assets/resources/BUNDLE_BUDGET.md`](assets/resources/BUNDLE_BUDGET.md)

重新生成资源：

```bash
python3 tools/process-assets.py      # 美术后处理
python3 tools/generate-audio.py      # 音频合成
node --experimental-strip-types tools/sync-config.ts   # JSON → TS 数据模块
```

---

## 当前状态

| 维度 | 状态 |
| --- | --- |
| 逻辑层功能 | 18 项中 **17 项完成**（余 1 项为 Cocos 场景搭建，需在编辑器内操作） |
| 美术资源 | 89 / 89（100%） |
| 音频资源 | 23 / 23（100%） |
| 单元测试 | 415 项通过 |
| 数值模拟 | 200 局胜率 99.3% |
| 性能预算 | 全部指标在 §7.3 预算内 |

---

## 文档

| 文档 | 内容 |
| --- | --- |
| [PRD.md](PRD.md) | 完整产品需求文档（设计、数值、流程、架构） |
| [`assets/scripts/README.md`](assets/scripts/README.md) | Cocos 场景搭建与组件绑定 |
| [`web/README.md`](web/README.md) | 浏览器试玩版说明 |
| [`server/README.md`](server/README.md) | 后端接口与部署 |
| [`extensions/star-wars-builder/README.md`](extensions/star-wars-builder/README.md) | 编辑器扩展说明 |

---

## License

MIT
