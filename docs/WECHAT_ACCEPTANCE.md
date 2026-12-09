# 微信小游戏真机验收清单

> 关联：`PRD.md` §15 上线质量门槛、§16.7 资源流水线与包体预算、任务 #68
> 验收对象：`src/platform/wechat/` 适配层 + `server/` 后端 + 微信开发者工具子域工程
> 说明：本清单中的本地可执行项已验证；带「真机」标记的项需要外部环境（真实 AppID/Secret、商户号、真机、微信开发者工具开放数据域子工程）

---

## 1. 本地可执行项（已验证）

### 1.1 后端接口全链路

```bash
rm -f server/data/store.json
npm run server -- --port 3100 --data /tmp/star-wars-acceptance.json
```

- [x] `POST /api/session/exchange` 登录换取会话 token（模拟模式 openId 稳定派生）
- [x] `GET /api/session/profile` 凭 token 拉取用户资料
- [x] `POST /api/leaderboard/submit` 上报成绩，`GET /api/leaderboard/fetch?type=total_score` 拉取榜单
- [x] `POST /api/redeem` 兑换码幂等（同码同用户当日仅一次）
- [x] 云存档上传 / 拉取 / 时间戳仲裁闭环
- [x] `npm run test:server` 34 项用例全部通过

### 1.2 逻辑层性能压测

```bash
npm run bench
```

- [x] 同屏 120 敌 + 300 敌弹 + 24 玩家弹
- [x] 逻辑层 P95 = 0.0355 ms，最大 0.4933 ms
- [x] 堆内存增长 1.19 MB / 8 MB 预算
- [x] 结论：逻辑层在 PRD 预算内 ✅

### 1.3 浏览器端到端（替代真机渲染验证）

```bash
npm run build:web
npm run test:web
```

- [x] 页面加载无 JS 错误
- [x] 8 类资源（美术 / 音频）实际可加载
- [x] 战斗击杀 / 计时推进正常
- [x] 皮肤渲染使用已装备贴图
- [x] 存档写入 localStorage

### 1.4 包体预算

```bash
du -sh dist-web
```

- [x] `dist-web` 约 11 MB（含资源），其中 `app.js` 约 332 KB
- [x] `assets/resources/BUNDLE_BUDGET.md` 已给出分包与 CDN 优化结论
- [x] 小游戏主包预算 ≤ 2 MB 的方案：`main` 分包 + 关卡分包 + 音频 CDN

---

## 2. 需外部环境执行（任务 #68 正式验收）

### 2.1 真实微信登录

前置条件：
- 已注册微信小游戏 AppID，获得 `WX_APPID` / `WX_SECRET`
- 服务器部署在中国大陆境内 HTTPS 域名，且加入微信开放平台 IP 白名单

执行步骤：
```bash
WX_APPID=<你的AppID> WX_SECRET=<你的Secret> npm run server
```

验收项：
- [ ] `wx.login()` 获取的 code 经后端 `code2session` 换取真实 `openId`
- [ ] 同一设备反复登录得到同一 openId
- [ ] 未授权 / 失败时降级为游客，游戏主流程不阻塞
- [ ] 游客进度在正式账号登录后可合并（`pending_merge` 标记）

### 2.2 开放数据域好友排行榜

前置条件：
- 微信开发者工具中创建开放数据域子域工程
- `game.json` 配置 `openDataContext` 指向子域
- 子域内调用 `wx.getFriendCloudStorage` 并渲染好友榜

执行步骤：
1. 在微信开发者工具中打开主域工程，配置开放数据域子域路径
2. 主域调用 `postFriendBoardMessage({ kind: 'show' })`
3. 子域拉取好友云存储数据并渲染
4. 真机扫码进入小游戏，观察好友榜是否显示

验收项：
- [ ] 好友榜可正常拉取（至少自己一条数据）
- [ ] 主域成绩上报后，子域榜单刷新
- [ ] 无好友时展示降级提示

### 2.3 支付链路（如需接入真实支付）

前置条件：
- 微信商户号、支付密钥
- 后端实现「下单 → 签名 → 客户端 `wx.requestMidasPayment`」
- 当前 `src/platform/wechat/index.ts` 中 `WechatPaymentAdapter` 保留接口，MVP 未接入真实支付

验收项：
- [ ] 下单成功率 ≥ 98%
- [ ] 掉单率 < 0.1%（客户端 / 服务端订单对账）
- [ ] 未成年人实名与消费限额校验通过

### 2.4 真机性能

前置条件：
- 中端机（如 iPhone 12 / 骁龙 870 级别）
- 低端机（2GB RAM，骁龙 6 系 / 骁龙 7 系入门）

执行步骤：
1. 用微信开发者工具或真机预览运行小游戏
2. 使用 Cocos 性能面板 + 系统性能工具采集帧率、内存、发热
3. 连续游玩 30 局，观察内存曲线

验收项：
- [ ] 中端机稳定 60 fps
- [ ] 低端机自动降级至 30 fps，无明显卡顿
- [ ] 连续 30 局无 OOM、无崩溃
- [ ] 冷启动到主菜单 ≤ 3 s
- [ ] 崩溃率 < 0.5%

### 2.5 真机包体检查

前置条件：
- Cocos 构建小游戏主包与分包
- 微信开发者工具上传体验版

验收项：
- [ ] 主包 ≤ 4 MB（或按 PRD 预算 ≤ 2 MB 的严格目标）
- [ ] 分包按需加载，首关资源在关卡分包 / CDN
- [ ] 音频全部走 CDN 或远程包
- [ ] 上传体验版后，真机首次下载与加载时间符合预期

---

## 3. 验收记录模板

| 验收项 | 机型 / 环境 | 日期 | 结果 | 备注 |
| --- | --- | --- | --- | --- |
| 真实登录 | | | | |
| 好友榜 | | | | |
| 支付 | | | | |
| 中端机帧率 | | | | |
| 低端机帧率 | | | | |
| 30 局内存 | | | | |
| 主包体积 | | | | |

---

## 4. 本地已验证结果（2026-12-09）

- `npm run test`：31 个测试文件、535 条断言通过
- `npm run typecheck`：通过
- `npm run test:server`：34 项通过
- `npm run bench`：逻辑层性能达标
- `npm run build:web && npm run test:web`：浏览器端到端通过
- `extensions/star-wars-builder`：Creator 3.8.8 一键搭建已修复并验证

> 上述结果仅覆盖本地可执行部分；第 2 节需真实 AppID / 商户号 / 真机 / 开放数据域环境后才能勾选。
