# 浏览器试玩版

> 关联：`src/core` 纯逻辑层 · `web/` 渲染层 · `tools/build-web.ts` 构建
> 目的：让**同一个逻辑层**在浏览器里实际跑起来 —— 既是开发调试工具，也是「程序可正常运行」的直接证据。

## 1. 为什么做这个

逻辑层（`src/core`）是零引擎依赖的纯 TypeScript，因此可以脱离 Cocos 直接在浏览器运行。这带来三个价值：

1. **快速验证**：改完逻辑立刻能在浏览器里看到效果，不必等 Cocos 编辑器编译
2. **跨环境一致性**：同一个 `BattleWorld` 在 Node（模拟器）与浏览器（试玩页）跑出相同行为
3. **降门槛体验**：策划 / 非程序同事可以直接打开试玩，不需要装 Cocos Creator

## 2. 启动

```bash
npm run build:web     # 构建到 dist-web/
cd dist-web && python3 -m http.server 8080
```

浏览器打开 `http://localhost:8080`。

## 3. 操作

| 操作 | 说明 |
| --- | --- |
| 拖拽画面 | 移动星舰（相对位移模式，与 Cocos 侧一致） |
| 空格 / 右下角按钮 | 释放主动技能 |
| A/D/W/S 或方向键 | 键盘移动（桌面调试用） |

**注意**：主炮垂直向上、无瞄准辅助（PRD §6.1 对位规则），需要横向移动让敌人进入自己所在的列才能命中。这是弹幕射击的核心操作，不是 bug。

## 4. 与 Cocos 版本的差异

| 项 | 试玩页 | Cocos 版 |
| --- | --- | --- |
| 渲染 | Canvas 2D | Cocos 节点 + Sprite |
| 音频 | Web Audio API | Cocos AudioSource |
| 存档 | localStorage | localStorage / wx storage |
| 资源路径 | `resources/xxx/yyy_01` + 扩展名探测 | `resources.load('xxx/yyy_01')` |
| 界面流程 | 仅战斗界面 | 完整 13 界面 |

**资源路径共用同一套约定**（`src/ui/cocos-contract.ts` 的 `ASSET_PATHS`），
由 `tools/validate-paths.ts` 与 `tests/resource-paths.test.ts` 双重校验，保证两侧不会漂移。

## 5. 文件结构

```
web/
├── index.html      页面结构
├── style.css       样式（竖屏 1080×1920 比例）
└── main.ts         渲染层 + 浏览器适配（输入、音频、资源加载）

tools/
├── build-web.ts    esbuild 打包 + 复制资源
└── test-web.ts     Playwright 端到端测试
```

## 6. 端到端测试

```bash
npm run test:web
```

用无头浏览器实际打开页面并验证：

- 页面加载无 JS 错误
- 关卡/舰型下拉已填充
- 8 类资源（美术/音频）实际可加载
- 点击「开始战斗」后战斗真的在跑（击杀数增长、计时器累计）
- 画布已绘制内容（采样像素颜色数）
- 无资源加载失败
- 存档写入 localStorage

截图会保存到 `dist-web/screenshot.png`。

> 测试优先使用系统安装的 Chrome（`/Applications/Google Chrome.app`），
> 找不到时回退到 playwright 已下载的 chromium。

## 7. 已知限制

- 背景层是「整屏场景图」而非可平铺贴图，视差只做偏移不做循环
- 近景层（陨石剪影）压暗到 35% 透明度，仍会轻微覆盖下方区域
- 音效为程序化合成（`tools/generate-audio.py`），非最终品质
- 本页为完整可玩试玩版：主菜单、舰船坞、图鉴、商店、兑换码（已并入设置界面）、签到/每日挑战、活动、成就、通行证、排行榜、无尽生存等界面均已实现并接线
- Cocos 版场景骨架与组件已就绪，但 UI 布局 / 贴图 / 按钮事件连线仍需编辑器实操（见 `assets/scripts/README.md`）
