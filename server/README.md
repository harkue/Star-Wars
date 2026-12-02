# 后端服务

> 关联：`PRD.md` §11 好友排行榜、§13 兑换码系统、§17 后续待补充第 1/2 项
> 客户端适配层：`src/platform/wechat/index.ts`

## 1. 启动

```bash
npm run server                    # 默认 3000 端口
npm run server -- --port 8080     # 指定端口
```

零外部依赖（仅 Node 内置模块），无需 `npm install` 即可运行。

## 2. 登录模式

| 模式 | 条件 | 行为 |
| --- | --- | --- |
| **模拟模式**（默认） | 未配置 `WX_APPID` / `WX_SECRET` | 由 `code` 稳定派生 openId，同一 code 恒得同一账号，可本地联调 |
| **真实模式** | 配置了 `WX_APPID` 与 `WX_SECRET` | 调用微信 `code2session` 换取真实 openId |

```bash
WX_APPID=wx1234567890 WX_SECRET=abcdef npm run server
```

切换到真实模式前需注意：
- 微信开放平台的 IP 白名单要包含服务器 IP
- `code2session` 每日调用次数有限额
- 真实模式会向微信服务器发起请求，需在**中国大陆境内**的服务器上运行

## 3. 接口

| 方法 | 路径 | 说明 | 鉴权 |
| --- | --- | --- | --- |
| POST | `/api/session/exchange` | `{ code }` → `{ token, openId }` | 否 |
| GET | `/api/session/profile` | `{ userId, displayName, avatarUrl }` | 是 |
| POST | `/api/leaderboard/submit` | 上报成绩 | 是 |
| GET | `/api/leaderboard/fetch?type=...` | 拉取榜单 | 是 |
| POST | `/api/redeem` | `{ code }` → 奖励 | 是 |
| GET | `/api/health` | 健康检查 | 否 |

鉴权方式：`Authorization: Bearer <token>`

### 榜单类型（`type` 参数）

| 值 | 含义 | 可选参数 |
| --- | --- | --- |
| `progress` | 进度榜（累计通关分） | — |
| `total_score` | 总分榜 | — |
| `high_score` | 单关最高分 | `stageId` |
| `speed_run` | 速通榜（用时最短） | `stageId` |
| `region` | 星域榜 | `region` |

### 内置兑换码

| 码 | 奖励 |
| --- | --- |
| `VIP666` | 星币 30,000 / 合金 5,000 / 晶体 100 / 碎片 50 |
| `VIP888` | 星币 88,000 / 合金 15,000 / 晶体 260 / 碎片 120 |
| `VIP999` | 星币 199,000 / 合金 35,000 / 晶体 600 / 碎片 300 |
| `SVIP666` | 星币 666,000 / 合金 120,000 / 晶体 2,000 / 碎片 1,000 |
| `DAILY888` | 星币 888 / 合金 120（每日限一次） |

> 正式环境的兑换码应由运营后台批量生成（PRD §13.6），此处内置的仅供联调。

## 4. 关键约束（已由测试覆盖）

| 约束 | 实现 | 对应 PRD |
| --- | --- | --- |
| 每用户每关只保留最高分 | 低分不覆盖高分 | §11.4 防刷分 |
| 异常分数拦截 | 分数范围 / 用时 / 星级校验 | §15 上线质量门槛 |
| 重复发奖 0 例 | 同码同用户每日仅一次 | §15 |
| 非法码拦截 | 白名单校验 | §13.5 |
| 写入失败不崩溃 | 持久化异常仅告警 | 健壮性 |

## 5. 客户端接入

`src/platform/wechat/index.ts` 的适配层通过接口契约与后端对接：

```ts
// 登录
const login = new WechatLoginAdapter(
  {
    exchangeCode: (code) => fetch('/api/session/exchange', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code }),
    }).then((r) => r.json()).then((d) => ({ token: d.token, openId: d.openId })),
    fetchProfile: (token) => fetch('/api/session/profile', {
      headers: { Authorization: `Bearer ${token}` },
    }).then((r) => r.json()).then((d) => ({
      userId: d.userId, displayName: d.displayName, avatarUrl: d.avatarUrl,
    })),
  },
  storage,
);

// 排行榜
const leaderboard = new WechatLeaderboardAdapter(
  {
    submit: (token, report) => fetch('/api/leaderboard/submit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify(report),
    }).then((r) => r.json()),
    fetch: (token, type, options) => fetch(
      `/api/leaderboard/fetch?type=${type}${options?.stageId ? `&stageId=${options.stageId}` : ''}`,
      { headers: { Authorization: `Bearer ${token}` } },
    ).then((r) => r.json()).then((d) => d.entries),
  },
  storage,
);
```

**正式环境需补充**：
- HTTPS 域名（微信小程序要求）
- `wx.request` 的合法域名白名单配置
- 服务端用户数据落库（当前是 JSON 文件，仅适合单机部署与联调）

## 6. 数据存储

```
server/data/store.json     用户 + 成绩 + 兑换记录
```

JSON 文件存储适合开发联调与单机部署。生产环境建议替换为：
- 用户与成绩 → MySQL / PostgreSQL
- 兑换记录 → 同上（需唯一索引保证幂等）
- 排行榜聚合 → Redis ZSet

## 7. 测试

```bash
node --experimental-strip-types server/test.ts
```

23 项用例，覆盖登录、鉴权、成绩上报与防刷分、异常拦截、兑换码幂等、榜单排序与筛选。
