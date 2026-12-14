/**
 * 后端接口测试
 * 用法：node --experimental-strip-types server/test.ts
 *
 * 启动一个临时服务实例，逐个验证接口行为。
 * 覆盖 PRD §15 上线质量门槛中的关键约束：
 * - 异常分数拦截
 * - 重复发奖为 0 例
 * - 非法码拦截
 */
import { spawn } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { rmSync } from 'node:fs';
import { EVENTS } from '../src/core/analytics/index.ts';

const here = dirname(fileURLToPath(import.meta.url));
const PORT = 3199;
const BASE = `http://127.0.0.1:${PORT}`;

interface TestCase {
  name: string;
  run: () => Promise<void>;
}

const tests: TestCase[] = [];
function test(name: string, run: () => Promise<void>): void {
  tests.push({ name, run });
}

async function api(
  path: string,
  options: { method?: string; body?: unknown; token?: string } = {},
): Promise<{ status: number; data: Record<string, unknown> }> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (options.token) headers.Authorization = `Bearer ${options.token}`;

  const resp = await fetch(`${BASE}${path}`, {
    method: options.method ?? 'GET',
    headers,
    body: options.body ? JSON.stringify(options.body) : undefined,
  });
  const data = (await resp.json()) as Record<string, unknown>;
  return { status: resp.status, data };
}

let token = '';

// ── 测试用例 ──────────────────────────────────────────────

test('健康检查可用', async () => {
  const { status, data } = await api('/api/health');
  if (status !== 200 || data.ok !== true) throw new Error('健康检查失败');
});

test('登录换取会话 token', async () => {
  const { status, data } = await api('/api/session/exchange', {
    method: 'POST',
    body: { code: 'test_code_1' },
  });
  if (status !== 200 || !data.token) throw new Error('登录失败');
  token = String(data.token);
});

test('同一 code 得到同一账号', async () => {
  const a = await api('/api/session/exchange', {
    method: 'POST',
    body: { code: 'test_code_same' },
  });
  const b = await api('/api/session/exchange', {
    method: 'POST',
    body: { code: 'test_code_same' },
  });
  if (a.data.openId !== b.data.openId) throw new Error('同一 code 返回了不同 openId');
});

test('不同 code 得到不同账号', async () => {
  const a = await api('/api/session/exchange', {
    method: 'POST',
    body: { code: 'test_code_A' },
  });
  const b = await api('/api/session/exchange', {
    method: 'POST',
    body: { code: 'test_code_B' },
  });
  if (a.data.openId === b.data.openId) throw new Error('不同 code 返回了相同 openId');
});

test('缺少 code 时拒绝登录', async () => {
  const { status } = await api('/api/session/exchange', { method: 'POST', body: {} });
  if (status !== 400) throw new Error('缺少 code 未被拒绝');
});

test('凭 token 拉取资料', async () => {
  const { status, data } = await api('/api/session/profile', { token });
  if (status !== 200 || !data.userId) throw new Error('拉取资料失败');
});

test('未登录时拉取资料被拒绝', async () => {
  const { status } = await api('/api/session/profile');
  if (status !== 401) throw new Error('未登录未被拒绝');
});

test('上报成绩成功', async () => {
  const { status, data } = await api('/api/leaderboard/submit', {
    method: 'POST',
    token,
    body: {
      stageId: '1-1', score: 5200, stars: 3,
      elapsed: 62.5, kills: 22, graze: 45, shipId: 'falcon',
    },
  });
  if (status !== 200 || data.kept !== true) throw new Error('上报失败');
});

test('更低分不覆盖更高分（防刷分）', async () => {
  const { data } = await api('/api/leaderboard/submit', {
    method: 'POST',
    token,
    body: { stageId: '1-1', score: 100, stars: 1, elapsed: 200, kills: 5 },
  });
  if (data.kept !== false) throw new Error('低分覆盖了高分');
});

test('更高分覆盖低分', async () => {
  const { data } = await api('/api/leaderboard/submit', {
    method: 'POST',
    token,
    body: { stageId: '1-1', score: 9000, stars: 3, elapsed: 55, kills: 30 },
  });
  if (data.kept !== true) throw new Error('高分未生效');
});

test('异常分数被拦截', async () => {
  for (const score of [-100, 99_999_999, Number.NaN]) {
    const { status, data } = await api('/api/leaderboard/submit', {
      method: 'POST',
      token,
      body: { stageId: '1-1', score },
    });
    if (status !== 400 || data.ok !== false) {
      throw new Error(`非法分数 ${score} 未被拦截`);
    }
  }
});

test('非法用时被拦截', async () => {
  for (const elapsed of [0, -5, 9999]) {
    const { status } = await api('/api/leaderboard/submit', {
      method: 'POST',
      token,
      body: { stageId: '1-1', score: 100, elapsed },
    });
    if (status !== 400) throw new Error(`非法用时 ${elapsed} 未被拦截`);
  }
});

test('非法星级被拦截', async () => {
  for (const stars of [-1, 4, 99]) {
    const { status } = await api('/api/leaderboard/submit', {
      method: 'POST',
      token,
      body: { stageId: '1-1', score: 100, stars },
    });
    if (status !== 400) throw new Error(`非法星级 ${stars} 未被拦截`);
  }
});

test('缺少必需字段被拒绝', async () => {
  const { status } = await api('/api/leaderboard/submit', {
    method: 'POST',
    token,
    body: { score: 100 },
  });
  if (status !== 400) throw new Error('缺少 stageId 未被拒绝');
});

test('未登录上报被拒绝', async () => {
  const { status } = await api('/api/leaderboard/submit', {
    method: 'POST',
    body: { stageId: '1-1', score: 100 },
  });
  if (status !== 401) throw new Error('未登录上报未被拒绝');
});

test('拉取榜单返回条目', async () => {
  const { status, data } = await api('/api/leaderboard/fetch?type=total_score', { token });
  const entries = data.entries as unknown[];
  if (status !== 200 || !Array.isArray(entries) || entries.length === 0) {
    throw new Error('榜单为空');
  }
  const first = entries[0] as { rank: number; isSelf: boolean };
  if (first.rank !== 1) throw new Error('排名错误');
});

test('榜单按分数降序', async () => {
  const { data } = await api('/api/leaderboard/fetch?type=total_score', { token });
  const entries = data.entries as { score: number }[];
  for (let i = 1; i < entries.length; i++) {
    if (entries[i]!.score > entries[i - 1]!.score) {
      throw new Error('榜单未按分数降序');
    }
  }
});

test('关卡筛选生效', async () => {
  await api('/api/leaderboard/submit', {
    method: 'POST',
    token,
    body: { stageId: '1-9', score: 3000, stars: 2, elapsed: 100 },
  });
  const { data } = await api('/api/leaderboard/fetch?type=high_score&stageId=1-9', { token });
  const entries = data.entries as { score: number }[];
  if (entries.length !== 1 || entries[0]!.score !== 3000) {
    throw new Error('关卡筛选未生效');
  }
});

test('V6.0 B：无尽分上报（stageId=endless 跳过用时校验）', async () => {
  // 无尽模式无单关用时概念：elapsed=0 也应被接受
  const { status, data } = await api('/api/leaderboard/submit', {
    method: 'POST',
    token,
    body: { stageId: 'endless', score: 2500, stars: 0, elapsed: 0, kills: 30 },
  });
  if (status !== 200 || data.kept !== true) throw new Error('无尽分上报失败');
});

test('V6.0 B：无尽榜与关卡榜数据隔离', async () => {
  // 已上报 1-1 / 1-9 / endless 混合成绩
  const endless = await api('/api/leaderboard/fetch?type=endless', { token });
  const endlessEntries = endless.data.entries as { score: number; stageId?: unknown }[];
  if (endlessEntries.length !== 1 || endlessEntries[0]!.score !== 2500) {
    throw new Error('无尽榜未按 stageId=endless 聚合');
  }
  // 关卡榜不得混入无尽分
  const high = await api('/api/leaderboard/fetch?type=high_score&stageId=1-1', { token });
  const highEntries = high.data.entries as { score: number }[];
  if (highEntries.some((e) => e.score > 9000 && e.score !== 9000 && e.score !== 5200)) {
    throw new Error('关卡榜混入无尽分');
  }
  if (highEntries.some((e) => e.score === 2500)) {
    throw new Error('关卡榜混入无尽分（2500）');
  }
});

test('上报成绩可附带幽灵轨迹（high_score 榜回传）', async () => {
  const replay = {
    stageId: '1-9',
    shipId: 'falcon',
    elapsed: 100,
    score: 3100,
    samples: [{ t: 0, x: 0, y: 0 }, { t: 100, x: 50, y: 60 }],
    events: [{ t: 5, kind: 'shoot', x: 10, y: 20 }],
  };
  const { status, data } = await api('/api/leaderboard/submit', {
    method: 'POST',
    token,
    body: {
      stageId: '1-9', score: 3100, stars: 2, elapsed: 100,
      kills: 10, graze: 5, shipId: 'falcon', replay,
    },
  });
  if (status !== 200 || data.kept !== true) throw new Error('带轨迹上报失败');

  const { data: fetched } = await api('/api/leaderboard/fetch?type=high_score&stageId=1-9', {
    token,
  });
  const entries = fetched.entries as { replay?: { samples: unknown[] } }[];
  if (!entries[0]?.replay?.samples) throw new Error('high_score 榜未回传幽灵轨迹');
});

test('非 high_score 榜单不返回幽灵轨迹', async () => {
  const { data } = await api('/api/leaderboard/fetch?type=total_score', { token });
  const entries = data.entries as { replay?: unknown }[];
  if (entries.some((e) => 'replay' in e)) throw new Error('total_score 榜不应携带轨迹');
});

test('近域星域榜只返回 near 关卡成绩', async () => {
  await api('/api/leaderboard/submit', {
    method: 'POST',
    token,
    body: { stageId: 'near-1', score: 12345, stars: 3, elapsed: 90 },
  });
  const { status, data } = await api('/api/leaderboard/fetch?type=region&region=near', {
    token,
  });
  const entries = data.entries as { score: number }[];
  if (status !== 200 || entries.length !== 1 || entries[0]!.score !== 12345) {
    throw new Error('近域榜筛选未生效');
  }
});

test('兑换码可兑换', async () => {
  const { status, data } = await api('/api/redeem', {
    method: 'POST',
    token,
    body: { code: 'vip666' },
  });
  if (status !== 200 || !data.rewards) throw new Error('兑换失败');
  const rewards = data.rewards as { starCoin: number };
  if (rewards.starCoin !== 30000) throw new Error('奖励数值错误');
});

test('同一码重复兑换被拒绝（重复发奖 0 例）', async () => {
  const { status } = await api('/api/redeem', {
    method: 'POST',
    token,
    body: { code: 'VIP666' },
  });
  if (status !== 409) throw new Error('重复兑换未被拒绝');
});

test('无效兑换码被拒绝', async () => {
  const { status } = await api('/api/redeem', {
    method: 'POST',
    token,
    body: { code: 'NOT_A_REAL_CODE' },
  });
  if (status !== 404) throw new Error('无效码未被拒绝');
});

test('同设备 24h 内兑换超 10 次被限流（PRD §13.5）', async () => {
  // 用不同码避免「同一码每日已兑换」干扰
  const codes = ['VIP888', 'VIP999', 'SVIP666', 'DAILY888'];
  for (let i = 0; i < 11; i++) {
    const code = codes[i % codes.length]!;
    // 同一账号用同一码会被 409 拒绝，用不同 token 模拟不同账号
    const r = await api('/api/redeem', {
      method: 'POST',
      token,
      body: { code, deviceId: 'test-device-001' },
    });
    // 前 10 次成功（同一码不同账号不冲突，但同一码同账号会 409）
    // 这里只验证第 11 次同设备请求返回 429
    if (i >= 10 && r.status !== 429) {
      throw new Error(`第 ${i + 1} 次同设备兑换应被限流(429)，实际 ${r.status}`);
    }
  }
});

test('同 IP 1h 内兑换超 30 次被限流（PRD §13.5）', async () => {
  // 用 X-Forwarded-For 模拟同 IP
  const codes = ['VIP666', 'VIP888', 'VIP999', 'SVIP666', 'DAILY888'];
  const headers = { 'X-Forwarded-For': '1.2.3.4' };
  for (let i = 0; i < 31; i++) {
    const resp = await fetch(`${BASE}/api/redeem`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
        'X-Forwarded-For': '1.2.3.4',
      },
      body: JSON.stringify({ code: codes[i % codes.length] }),
    });
    if (i >= 30 && resp.status !== 429) {
      throw new Error(`第 ${i + 1} 次同 IP 兑换应被限流(429)，实际 ${resp.status}`);
    }
  }
});

test('未登录兑换被拒绝', async () => {
  const { status } = await api('/api/redeem', {
    method: 'POST',
    body: { code: 'VIP888' },
  });
  if (status !== 401) throw new Error('未登录兑换未被拒绝');
});

test('埋点事件可上报', async () => {
  const { status, data } = await api('/api/events', {
    method: 'POST',
    body: {
      name: EVENTS.APP_LAUNCH,
      params: { platform: 'web' },
      timestamp: Date.now(),
      sessionId: 'events-valid',
      platform: 'web',
    },
  });
  if (status !== 200 || data.accepted !== 1) throw new Error('埋点上报失败');
});

test('埋点支持批量上报', async () => {
  const event = {
    name: EVENTS.STAGE_MAP_SHOW,
    params: {},
    timestamp: Date.now(),
    sessionId: 'events-batch',
    platform: 'web',
  };
  const { status, data } = await api('/api/events', {
    method: 'POST',
    body: [event, { ...event, name: EVENTS.SHIPYARD_SHOW }],
  });
  if (status !== 200 || data.accepted !== 2) throw new Error('批量埋点失败');
});

test('未知埋点事件被拒绝', async () => {
  const { status } = await api('/api/events', {
    method: 'POST',
    body: {
      name: 'not_a_registered_event', params: {},
      timestamp: Date.now(), sessionId: 'events-invalid', platform: 'web',
    },
  });
  if (status !== 400) throw new Error('未知事件未被拒绝');
});

test('含隐私字段的埋点被拒绝', async () => {
  const { status } = await api('/api/events', {
    method: 'POST',
    body: {
      name: EVENTS.APP_LAUNCH, params: { email: 'a@b.com' },
      timestamp: Date.now(), sessionId: 'events-pii', platform: 'web',
    },
  });
  if (status !== 400) throw new Error('隐私字段未被拒绝');
});

test('埋点频率限制生效', async () => {
  const event = {
    name: EVENTS.APP_LAUNCH, params: {},
    timestamp: Date.now(), sessionId: 'events-rate', platform: 'web',
  };
  // 先发满 100 条（每批最多 20 条），下一条应被限流
  for (let i = 0; i < 5; i++) {
    const ok = await api('/api/events', {
      method: 'POST',
      body: Array.from({ length: 20 }, () => event),
    });
    if (ok.status !== 200) throw new Error('批量上报未成功');
  }
  const { status } = await api('/api/events', {
    method: 'POST',
    body: event,
  });
  if (status !== 429) throw new Error(`频率限制未生效: ${status}`);
});

test('不存在的接口返回 404', async () => {
  const { status } = await api('/api/not-exist');
  if (status !== 404) throw new Error('未知接口未返回 404');
});

// ── 云存档（PRD §14）─────────────────────────────────────

function makeSave(updatedAt: number): Record<string, unknown> {
  return {
    schema_version: 1,
    updatedAt,
    stages: {},
    ships: {},
    selectedShip: 'falcon',
    escorts: [],
    currencies: { starCoin: 100, alloy: 50, crystal: 1, skinShard: 2, sweepTicket: 0 },
    collection: { enemies: [], bosses: [], skins: [] },
    settings: {},
    redeemHistory: [],
  };
}

test('云存档上传需要登录', async () => {
  const { status } = await api('/api/save', { method: 'POST', body: makeSave(Date.now()) });
  if (status !== 401) throw new Error(`未登录上传应 401，实际 ${status}`);
});

test('云存档上传与拉取闭环', async () => {
  const save = makeSave(Date.now());
  const up = await api('/api/save', { method: 'POST', body: save, token });
  if (up.status !== 200 || up.data.ok !== true) throw new Error('上传失败');
  const down = await api('/api/save', { token });
  if (down.status !== 200 || down.data.ok !== true) throw new Error('拉取失败');
  const remote = down.data.save as Record<string, unknown>;
  if (remote.schema_version !== 1) throw new Error('拉取内容不完整');
});

test('云端较新时拒绝旧档覆盖（409）', async () => {
  const now = Date.now();
  const newer = await api('/api/save', { method: 'POST', body: makeSave(now + 5000), token });
  if (newer.status !== 200) throw new Error('新档上传失败');
  const older = await api('/api/save', { method: 'POST', body: makeSave(now), token });
  if (older.status !== 409) throw new Error(`旧档覆盖应 409，实际 ${older.status}`);
  if (typeof older.data.serverUpdatedAt !== 'number') throw new Error('应返回 serverUpdatedAt');
});

test('非法存档被拒绝（400）', async () => {
  const bad = { schema_version: 1, updatedAt: Date.now(), currencies: { starCoin: -999 } };
  const { status } = await api('/api/save', { method: 'POST', body: bad, token });
  if (status !== 400) throw new Error(`负数货币应 400，实际 ${status}`);
});

test('超大存档被拒绝（413）', async () => {
  const big = { ...makeSave(Date.now()), junk: 'x'.repeat(70 * 1024) };
  const { status } = await api('/api/save', { method: 'POST', body: big, token });
  if (status !== 413) throw new Error(`超限存档应 413，实际 ${status}`);
});

// ── 执行 ──────────────────────────────────────────────────
async function main(): Promise<void> {
  // 独立数据文件，保证测试幂等（不污染开发数据，也不受历史数据影响）
  const dataFile = join(here, 'data', `test-${PORT}.json`);
  rmSync(dataFile, { force: true });

  const child = spawn(
    'node',
    [
      '--experimental-strip-types', join(here, 'index.ts'),
      '--port', String(PORT),
      '--data', dataFile,
    ],
    { stdio: ['ignore', 'ignore', 'pipe'] },
  );

  // 等待服务就绪
  let ready = false;
  for (let i = 0; i < 40; i++) {
    await new Promise((r) => setTimeout(r, 150));
    try {
      const resp = await fetch(`${BASE}/api/health`);
      if (resp.ok) {
        ready = true;
        break;
      }
    } catch {
      // 继续等待
    }
  }

  if (!ready) {
    child.kill();
    console.error('服务启动失败');
    process.exit(1);
  }

  let passed = 0;
  let failed = 0;

  for (const t of tests) {
    try {
      await t.run();
      passed += 1;
      console.log(`  ✓ ${t.name}`);
    } catch (err) {
      failed += 1;
      console.log(`  ✗ ${t.name}\n      ${String(err)}`);
    }
  }

  child.kill();
  rmSync(dataFile, { force: true });

  console.log('');
  console.log(`后端测试：${passed} 通过，${failed} 失败（共 ${tests.length}）`);
  if (failed > 0) process.exit(1);
}

void main();
