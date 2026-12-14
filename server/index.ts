/**
 * 微信小游戏后端服务（最小实现）
 * 用法：node server/index.js [--port 3000]
 *
 * 提供 src/platform/wechat/ 适配层需要的接口：
 *   POST /api/session/exchange   wx.login code → 会话 token
 *   GET  /api/session/profile    token → 用户资料
 *   POST /api/leaderboard/submit 上报成绩
 *   GET  /api/leaderboard/fetch  拉取榜单
 *   POST /api/redeem             兑换码兑换
 *   POST /api/events             埋点事件上报
 *   GET  /api/health             健康检查
 *
 * 设计：
 * - 零外部依赖（Node 内置 http），npm install 即可跑
 * - 内存存储为主，文件持久化可选
 * - 登录默认用「模拟模式」：本地生成 openId，不请求微信服务器。
 *   配置 WX_APPID + WX_SECRET 后自动切换为真实 code2session。
 */
import { createServer } from 'node:http';
import { randomUUID, createHash } from 'node:crypto';
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { EVENTS } from '../src/core/analytics/index.ts';
import type { GhostReplay } from '../src/core/ghost/index.ts';

const here = dirname(fileURLToPath(import.meta.url));

// ── 配置 ──────────────────────────────────────────────────
const args = process.argv.slice(2);
function arg(name: string, fallback: string): string {
  const i = args.indexOf(`--${name}`);
  return i >= 0 ? args[i + 1]! : fallback;
}
const PORT = Number(arg('port', process.env.PORT ?? '3000'));
const WX_APPID = process.env.WX_APPID ?? '';
const WX_SECRET = process.env.WX_SECRET ?? '';
/** 数据文件路径（测试用独立文件保证隔离与幂等） */
const DATA_FILE = resolve(arg('data', join(here, 'data', 'store.json')));
const DATA_DIR = dirname(DATA_FILE);
/** 是否真实调用微信 code2session */
const USE_REAL_WX = WX_APPID !== '' && WX_SECRET !== '';

// ── 存储 ──────────────────────────────────────────────────
interface UserRecord {
  openId: string;
  token: string;
  displayName: string;
  avatarUrl?: string;
  createdAt: number;
}

interface ScoreRecord {
  userId: string;
  displayName: string;
  stageId: string;
  score: number;
  stars: number;
  elapsed: number;
  kills: number;
  graze: number;
  shipId: string;
  /** V4.0 F4：幽灵轨迹（随最佳成绩保存，供好友竞速回放） */
  replay?: GhostReplay;
  updatedAt: number;
}

interface Store {
  users: Record<string, UserRecord>; // token → user
  byOpenId: Record<string, string>; // openId → token
  scores: ScoreRecord[]; // 全部成绩（按用户取最高）
  redeemed: Record<string, { code: string; userId: string; at: number }>;
  /** 云存档（PRD §14）：openId → 最新存档 */
  saves: Record<string, { save: Record<string, unknown>; updatedAt: number }>;
  /** 兑换风控日志（PRD §13.5）：设备/IP 维度限流 */
  redeemLog: { ip: string; device: string; at: number }[];
}

function loadStore(): Store {
  if (existsSync(DATA_FILE)) {
    try {
      const parsed = JSON.parse(readFileSync(DATA_FILE, 'utf8')) as Partial<Store>;
      // 兼容旧数据文件：缺失字段补默认值
      return {
        users: parsed.users ?? {},
        byOpenId: parsed.byOpenId ?? {},
        scores: parsed.scores ?? [],
        redeemed: parsed.redeemed ?? {},
        saves: parsed.saves ?? {},
        redeemLog: parsed.redeemLog ?? [],
      };
    } catch {
      // 损坏则重建
    }
  }
  return { users: {}, byOpenId: {}, scores: [], redeemed: {}, saves: {}, redeemLog: [] };
}

const store = loadStore();

/**
 * 持久化到磁盘
 *
 * 写入失败**不应导致服务崩溃**——磁盘满、权限受限、只读文件系统
 * 在生产环境同样会发生。失败时只记录日志，内存数据继续可用。
 */
function saveStore(): void {
  try {
    if (!existsSync(DATA_DIR)) mkdirSync(DATA_DIR, { recursive: true });
    writeFileSync(DATA_FILE, JSON.stringify(store, null, 2), 'utf8');
  } catch (err) {
    console.warn('[store] 持久化失败（内存数据仍有效）:', String(err));
  }
}

// ── 埋点事件（PRD §16.3）──────────────────────────────────
interface EventRecord {
  name: string;
  params: Record<string, string | number | boolean>;
  timestamp: number;
  sessionId: string;
  platform: string;
  receivedAt: number;
  /** 登录用户（若上报时携带有效 token）；不记录原始 token */
  userId?: string;
}

const EVENT_NAMES = new Set<string>(Object.values(EVENTS));
const EVENT_BUFFER_LIMIT = 5000;
const EVENT_RATE_WINDOW_MS = 10_000;
const EVENT_RATE_LIMIT = 100;
const EVENT_BODY_LIMIT = 64 * 1024;
const PII_PARAM_KEYS = new Set([
  'email', 'phone', 'mobile', 'idcard', 'id_card', 'address',
  'openid', 'open_id', 'unionid', 'token', 'authorization',
  'password', 'secret', 'realname', 'real_name',
]);
const eventBuffer: EventRecord[] = [];
const eventRate = new Map<string, number[]>();

/** 简单滑动窗口限流：同一个会话/用户 10s 内最多 100 条 */
function allowEvents(key: string, count: number): boolean {
  const now = Date.now();
  const recent = (eventRate.get(key) ?? []).filter((t) => now - t < EVENT_RATE_WINDOW_MS);
  if (recent.length + count > EVENT_RATE_LIMIT) {
    eventRate.set(key, recent);
    return false;
  }
  for (let i = 0; i < count; i++) recent.push(now);
  eventRate.set(key, recent);
  return true;
}

/** 校验单条事件；不采集可识别个人身份的字段 */
function validateEvent(
  raw: unknown,
  userId: string | undefined,
): { ok: true; event: EventRecord } | { ok: false; error: string } {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { ok: false, error: '事件格式非法' };
  }
  const value = raw as Record<string, unknown>;
  if (typeof value.name !== 'string' || !EVENT_NAMES.has(value.name)) {
    return { ok: false, error: '未知事件名' };
  }
  if (
    typeof value.timestamp !== 'number' ||
    !Number.isFinite(value.timestamp) ||
    value.timestamp <= 0
  ) {
    return { ok: false, error: '时间戳非法' };
  }
  if (typeof value.sessionId !== 'string' || value.sessionId.length > 64) {
    return { ok: false, error: '会话 ID 非法' };
  }
  if (typeof value.platform !== 'string' || value.platform.length > 32) {
    return { ok: false, error: '平台字段非法' };
  }
  if (!value.params || typeof value.params !== 'object' || Array.isArray(value.params)) {
    return { ok: false, error: '事件参数非法' };
  }

  const params: Record<string, string | number | boolean> = {};
  for (const [key, param] of Object.entries(value.params as Record<string, unknown>)) {
    if (PII_PARAM_KEYS.has(key.toLowerCase())) {
      return { ok: false, error: `参数 ${key} 涉及隐私，禁止上报` };
    }
    if (key.length > 32 || Object.keys(params).length >= 24) {
      return { ok: false, error: '事件参数过多' };
    }
    if (typeof param === 'string') {
      if (param.length > 128) return { ok: false, error: '字符串参数过长' };
      params[key] = param;
    } else if (typeof param === 'number') {
      if (!Number.isFinite(param)) return { ok: false, error: '数值参数非法' };
      params[key] = param;
    } else if (typeof param === 'boolean') {
      params[key] = param;
    } else {
      return { ok: false, error: '参数类型非法' };
    }
  }

  return {
    ok: true,
    event: {
      name: value.name,
      params,
      timestamp: value.timestamp,
      sessionId: value.sessionId,
      platform: value.platform,
      receivedAt: Date.now(),
      ...(userId ? { userId } : {}),
    },
  };
}

// ── 兑换码（PRD §13.2）────────────────────────────────────
/**
 * 兑换码档位（PRD §13.3）
 * 实际发放需运营后台生成，这里内置测试用码。
 */
const REDEEM_CODES: Record<string, { rewards: Record<string, number>; label: string }> = {
  VIP666: {
    label: 'VIP 礼包',
    rewards: { starCoin: 30000, alloy: 5000, crystal: 100, skinShard: 50 },
  },
  VIP888: {
    label: '高级礼包',
    rewards: { starCoin: 88000, alloy: 15000, crystal: 260, skinShard: 120 },
  },
  VIP999: {
    label: '至尊礼包',
    rewards: { starCoin: 199000, alloy: 35000, crystal: 600, skinShard: 300 },
  },
  SVIP666: {
    label: '终极礼包',
    rewards: { starCoin: 666000, alloy: 120000, crystal: 2000, skinShard: 1000 },
  },
  DAILY888: {
    label: '每日签到码',
    rewards: { starCoin: 888, alloy: 120 },
  },
};

// ── 工具 ──────────────────────────────────────────────────
function json(res: import('node:http').ServerResponse, code: number, body: unknown): void {
  const payload = JSON.stringify(body);
  res.writeHead(code, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  });
  res.end(payload);
}

async function readBody(req: import('node:http').IncomingMessage): Promise<unknown> {
  const chunks: Buffer[] = [];
  for await (const c of req) chunks.push(c as Buffer);
  if (chunks.length === 0) return {};
  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8'));
  } catch {
    return {};
  }
}

/** 埋点/云存档专用：限制请求体大小，避免异常客户端刷爆内存 */
async function readLimitedJson(
  req: import('node:http').IncomingMessage,
  limit = EVENT_BODY_LIMIT,
): Promise<unknown> {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const c of req) {
    const chunk = c as Buffer;
    size += chunk.length;
    if (size > limit) return null;
    chunks.push(chunk);
  }
  if (chunks.length === 0) return null;
  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8'));
  } catch {
    return null;
  }
}

/** 云存档请求体上限（PRD §14：存档体量小，64KB 足够） */
const SAVE_BODY_LIMIT = 64 * 1024;

function authUser(req: import('node:http').IncomingMessage): UserRecord | null {
  const header = req.headers.authorization ?? '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : '';
  return store.users[token] ?? null;
}

// ── 云存档（PRD §14）──────────────────────────────────────

/** 校验云存档请求体：结构完整性 + 货币不可为负 */
function validateSave(
  raw: unknown,
): { ok: true; save: Record<string, unknown>; updatedAt: number } | { ok: false; error: string } {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { ok: false, error: '存档必须是对象' };
  }
  const s = raw as Record<string, unknown>;
  if (typeof s.schema_version !== 'number') {
    return { ok: false, error: '缺少 schema_version' };
  }
  if (typeof s.updatedAt !== 'number' || !Number.isFinite(s.updatedAt)) {
    return { ok: false, error: '缺少 updatedAt' };
  }
  if (!s.ships || typeof s.ships !== 'object' || Array.isArray(s.ships)) {
    return { ok: false, error: '缺少 ships' };
  }
  if (!s.stages || typeof s.stages !== 'object' || Array.isArray(s.stages)) {
    return { ok: false, error: '缺少 stages' };
  }
  const cur = s.currencies;
  if (!cur || typeof cur !== 'object' || Array.isArray(cur)) {
    return { ok: false, error: '缺少 currencies' };
  }
  for (const [k, v] of Object.entries(cur as Record<string, unknown>)) {
    if (typeof v !== 'number' || !Number.isFinite(v) || v < 0) {
      return { ok: false, error: `货币数据非法: ${k}` };
    }
  }
  return { ok: true, save: s, updatedAt: s.updatedAt };
}

/** 上传云存档（时间戳仲裁：云端较新时拒绝旧档覆盖） */
async function handleSaveUpload(
  req: import('node:http').IncomingMessage,
  res: import('node:http').ServerResponse,
): Promise<void> {
  const user = authUser(req);
  if (!user) {
    json(res, 401, { ok: false, error: '未登录' });
    return;
  }
  const raw = await readLimitedJson(req, SAVE_BODY_LIMIT);
  if (raw === null) {
    json(res, 413, { ok: false, error: '存档过大（上限 64KB）' });
    return;
  }
  const v = validateSave(raw);
  if (!v.ok) {
    json(res, 400, { ok: false, error: v.error });
    return;
  }
  const existing = store.saves[user.openId];
  if (existing && existing.updatedAt > v.updatedAt) {
    json(res, 409, {
      ok: false,
      error: '云端存档较新，拒绝旧档覆盖',
      serverUpdatedAt: existing.updatedAt,
    });
    return;
  }
  store.saves[user.openId] = { save: v.save, updatedAt: v.updatedAt };
  saveStore();
  json(res, 200, { ok: true, updatedAt: v.updatedAt });
}

/** 拉取云存档 */
function handleSaveDownload(
  req: import('node:http').IncomingMessage,
  res: import('node:http').ServerResponse,
): void {
  const user = authUser(req);
  if (!user) {
    json(res, 401, { ok: false, error: '未登录' });
    return;
  }
  const rec = store.saves[user.openId];
  if (!rec) {
    json(res, 404, { ok: false, error: '暂无云存档' });
    return;
  }
  json(res, 200, { ok: true, save: rec.save, updatedAt: rec.updatedAt });
}

/** 接收单条或批量埋点事件（失败不应影响游戏主流程） */
async function handleEvents(
  req: import('node:http').IncomingMessage,
  res: import('node:http').ServerResponse,
): Promise<void> {
  const body = await readLimitedJson(req);
  if (body === null) {
    json(res, 400, { ok: false, error: '请求体为空或过大' });
    return;
  }
  const rawEvents = Array.isArray(body) ? body : [body];
  if (rawEvents.length === 0 || rawEvents.length > 20) {
    json(res, 400, { ok: false, error: '单次最多上报 20 条事件' });
    return;
  }

  const user = authUser(req);
  const accepted: EventRecord[] = [];
  for (const raw of rawEvents) {
    const result = validateEvent(raw, user?.openId);
    if (!result.ok) {
      json(res, 400, { ok: false, error: result.error });
      return;
    }
    accepted.push(result.event);
  }

  const first = accepted[0]!;
  const rateKey = user?.openId ?? `${first.platform}:${first.sessionId}`;
  if (!allowEvents(rateKey, accepted.length)) {
    json(res, 429, { ok: false, error: '上报过于频繁' });
    return;
  }

  for (const event of accepted) eventBuffer.push(event);
  if (eventBuffer.length > EVENT_BUFFER_LIMIT) {
    eventBuffer.splice(0, eventBuffer.length - EVENT_BUFFER_LIMIT);
  }
  json(res, 200, { ok: true, accepted: accepted.length, buffered: eventBuffer.length });
}

/** 微信 code2session（真实模式） */
async function wxCode2Session(code: string): Promise<{ openid: string } | null> {
  const url = `https://api.weixin.qq.com/sns/jscode2session?appid=${WX_APPID}&secret=${WX_SECRET}&js_code=${encodeURIComponent(code)}&grant_type=authorization_code`;
  try {
    const resp = await fetch(url);
    const data = (await resp.json()) as { openid?: string; errcode?: number; errmsg?: string };
    if (data.openid) return { openid: data.openid };
    console.warn('[wx] code2session 失败:', data.errcode, data.errmsg);
    return null;
  } catch (err) {
    console.warn('[wx] code2session 请求异常:', String(err));
    return null;
  }
}

// ── 路由 ──────────────────────────────────────────────────

async function handleExchange(req: import('node:http').IncomingMessage, res: import('node:http').ServerResponse): Promise<void> {
  const body = (await readBody(req)) as { code?: string };
  if (!body.code) {
    json(res, 400, { ok: false, error: '缺少 code' });
    return;
  }

  let openId: string;
  if (USE_REAL_WX) {
    const session = await wxCode2Session(body.code);
    if (!session) {
      json(res, 401, { ok: false, error: 'code2session 失败' });
      return;
    }
    openId = session.openid;
  } else {
    // 模拟模式：由 code 稳定派生 openId，保证同一 code 得到同一账号
    openId = 'mock_' + createHash('sha1').update(body.code).digest('hex').slice(0, 16);
  }

  let token = store.byOpenId[openId];
  if (!token) {
    token = randomUUID();
    store.byOpenId[openId] = token;
    store.users[token] = {
      openId,
      token,
      displayName: `指挥官${openId.slice(-4).toUpperCase()}`,
      createdAt: Date.now(),
    };
    saveStore();
  }

  json(res, 200, { ok: true, token, openId });
}

function handleProfile(req: import('node:http').IncomingMessage, res: import('node:http').ServerResponse): void {
  const user = authUser(req);
  if (!user) {
    json(res, 401, { ok: false, error: '未登录' });
    return;
  }
  json(res, 200, {
    ok: true,
    userId: user.openId,
    displayName: user.displayName,
    avatarUrl: user.avatarUrl,
  });
}

async function handleSubmit(req: import('node:http').IncomingMessage, res: import('node:http').ServerResponse): Promise<void> {
  const user = authUser(req);
  if (!user) {
    json(res, 401, { ok: false, error: '未登录' });
    return;
  }
  const body = (await readBody(req)) as {
    stageId?: string;
    score?: number;
    stars?: number;
    elapsed?: number;
    kills?: number;
    graze?: number;
    shipId?: string;
    /** V4.0 F4：幽灵轨迹（可选） */
    replay?: GhostReplay;
  };

  if (!body.stageId || typeof body.score !== 'number') {
    json(res, 400, { ok: false, error: '缺少 stageId 或 score' });
    return;
  }

  // V6.0 B：无尽模式以 stageId='endless' 上报（无单关概念，服务端按无尽分聚合）
  const isEndless = body.stageId === 'endless';

  // 异常分数拦截（PRD §15 上线质量门槛：准确率 ≥ 95%）
  const score = body.score;
  if (!Number.isFinite(score) || score < 0 || score > 5_000_000) {
    json(res, 400, { ok: false, error: '分数非法' });
    return;
  }
  if (body.elapsed !== undefined && !isEndless && (body.elapsed <= 0 || body.elapsed > 3600)) {
    json(res, 400, { ok: false, error: '用时非法' });
    return;
  }
  if (body.stars !== undefined && (body.stars < 0 || body.stars > 3)) {
    json(res, 400, { ok: false, error: '星级非法' });
    return;
  }

  const record: ScoreRecord = {
    userId: user.openId,
    displayName: user.displayName,
    stageId: body.stageId,
    score: Math.floor(score),
    stars: body.stars ?? 0,
    elapsed: body.elapsed ?? 0,
    kills: body.kills ?? 0,
    graze: body.graze ?? 0,
    shipId: body.shipId ?? 'falcon',
    replay: body.replay,
    updatedAt: Date.now(),
  };

  // 每用户每关只保留最高分（防刷分，PRD §11.4）
  const idx = store.scores.findIndex(
    (s) => s.userId === user.openId && s.stageId === body.stageId,
  );
  if (idx >= 0) {
    if (store.scores[idx]!.score >= record.score) {
      json(res, 200, { ok: true, kept: false });
      return;
    }
    store.scores[idx] = record;
  } else {
    store.scores.push(record);
  }
  saveStore();

  json(res, 200, { ok: true, kept: true });
}

function handleFetch(req: import('node:http').IncomingMessage, res: import('node:http').ServerResponse): void {
  const user = authUser(req);
  const url = new URL(req.url ?? '/', 'http://localhost');
  const type = url.searchParams.get('type') ?? 'progress';
  const stageId = url.searchParams.get('stageId');
  const region = url.searchParams.get('region');

  let pool = store.scores.slice();

  // 榜单类型筛选（PRD §11.2）
  switch (type) {
    case 'progress':
      // 进度榜：按已通关关卡数
      break;
    case 'total_score':
      // 累计分：按用户汇总
      break;
    case 'high_score':
      if (stageId) pool = pool.filter((s) => s.stageId === stageId);
      break;
    case 'speed_run':
      pool = pool.filter((s) => s.elapsed > 0);
      break;
    case 'region':
      if (region) {
        pool = pool.filter((s) => s.stageId.startsWith(region));
      }
      break;
    case 'endless':
      // V6.0 B：无尽分榜（stageId='endless' 的记录，按用户取最高分）
      pool = pool.filter((s) => s.stageId === 'endless');
      break;
    default:
      break;
  }

  // 聚合
  const byUser = new Map<string, ScoreRecord>();
  for (const s of pool) {
    const cur = byUser.get(s.userId);
    if (!cur) {
      byUser.set(s.userId, { ...s });
      continue;
    }
    if (type === 'total_score') {
      byUser.set(s.userId, {
        ...cur,
        score: cur.score + s.score,
        stars: Math.max(cur.stars, s.stars),
      });
    } else if (type === 'speed_run') {
      if (s.elapsed < cur.elapsed) byUser.set(s.userId, { ...s });
    } else if (type === 'progress') {
      byUser.set(s.userId, {
        ...cur,
        score: cur.score + s.score,
        stars: Math.max(cur.stars, s.stars),
      });
    } else {
      if (s.score > cur.score) byUser.set(s.userId, { ...s });
    }
  }

  const entries = [...byUser.values()]
    .sort((a, b) => b.score - a.score)
    .slice(0, 100)
    .map((s, i) => ({
      rank: i + 1,
      userId: s.userId,
      displayName: s.displayName,
      score: s.score,
      stars: s.stars,
      isSelf: user ? s.userId === user.openId : false,
      // V4.0 F4：high_score 榜单附带回放轨迹（好友幽灵竞速数据源）
      ...(type === 'high_score' ? { replay: s.replay } : {}),
    }));

  json(res, 200, { ok: true, entries });
}

async function handleRedeem(req: import('node:http').IncomingMessage, res: import('node:http').ServerResponse): Promise<void> {
  const user = authUser(req);
  if (!user) {
    json(res, 401, { ok: false, error: '未登录' });
    return;
  }
  const body = (await readBody(req)) as { code?: string; deviceId?: string };

  const code = (body.code ?? '').trim().toUpperCase();
  if (!code) {
    json(res, 400, { ok: false, error: '缺少兑换码' });
    return;
  }

  const spec = REDEEM_CODES[code];
  if (!spec) {
    json(res, 404, { ok: false, error: '兑换码无效' });
    return;
  }

  // PRD §13.5：设备/IP 维度限流（同设备 24h ≤ 10 次，同 IP 1h ≤ 30 次）
  const ip = (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() ?? '';
  const device = body.deviceId ?? '';
  const now = Date.now();
  // 清理过期日志（24h 前）
  store.redeemLog = store.redeemLog.filter((e) => now - e.at < 24 * 3600 * 1000);
  const deviceCount = store.redeemLog.filter(
    (e) => e.device === device && now - e.at < 24 * 3600 * 1000,
  ).length;
  const ipCount = store.redeemLog.filter(
    (e) => e.ip === ip && now - e.at < 3600 * 1000,
  ).length;
  if (device && deviceCount >= 10) {
    json(res, 429, { ok: false, error: '兑换过于频繁，请 24 小时后再试' });
    return;
  }
  if (ip && ipCount >= 30) {
    json(res, 429, { ok: false, error: '兑换过于频繁，请稍后再试' });
    return;
  }
  // 记录本次尝试（含 409 重复兑换，防暴力枚举）
  store.redeemLog.push({ ip, device, at: now });

  // 同一码每日只能兑换 1 次（PRD §13.3 DAILY888）
  const today = new Date().toISOString().slice(0, 10);
  const used = Object.values(store.redeemed).find(
    (r) => r.code === code && r.userId === user.openId && new Date(r.at).toISOString().slice(0, 10) === today,
  );
  if (used) {
    json(res, 409, { ok: false, error: '该码今日已兑换' });
    return;
  }

  store.redeemed[`${user.openId}:${code}:${Date.now()}`] = {
    code,
    userId: user.openId,
    at: Date.now(),
  };
  saveStore();

  json(res, 200, {
    ok: true,
    label: spec.label,
    rewards: spec.rewards,
  });
}

// ── 服务器 ────────────────────────────────────────────────
const server = createServer((req, res) => {
  const url = new URL(req.url ?? '/', 'http://localhost');
  const path = url.pathname;

  if (req.method === 'OPTIONS') {
    json(res, 204, {});
    return;
  }

  if (path === '/api/health') {
    json(res, 200, {
      ok: true,
      mode: USE_REAL_WX ? 'wechat' : 'mock',
      users: Object.keys(store.users).length,
      scores: store.scores.length,
    });
    return;
  }

  if (path === '/api/session/exchange' && req.method === 'POST') {
    void handleExchange(req, res);
    return;
  }
  if (path === '/api/session/profile' && req.method === 'GET') {
    handleProfile(req, res);
    return;
  }
  if (path === '/api/leaderboard/submit' && req.method === 'POST') {
    void handleSubmit(req, res);
    return;
  }
  if (path === '/api/leaderboard/fetch' && req.method === 'GET') {
    handleFetch(req, res);
    return;
  }
  if (path === '/api/redeem' && req.method === 'POST') {
    void handleRedeem(req, res);
    return;
  }
  if (path === '/api/events' && req.method === 'POST') {
    void handleEvents(req, res);
    return;
  }
  if (path === '/api/save' && req.method === 'POST') {
    void handleSaveUpload(req, res);
    return;
  }
  if (path === '/api/save' && req.method === 'GET') {
    handleSaveDownload(req, res);
    return;
  }

  json(res, 404, { ok: false, error: '接口不存在' });
});

server.listen(PORT, () => {
  console.log(`星际大战后端已启动：http://localhost:${PORT}`);
  console.log(`  登录模式：${USE_REAL_WX ? '真实微信 code2session' : '模拟（未配置 WX_APPID / WX_SECRET）'}`);
  console.log(`  数据文件：${DATA_FILE}`);
  console.log('');
  console.log('可用接口：');
  console.log('  POST /api/session/exchange    { code }');
  console.log('  GET  /api/session/profile     Authorization: Bearer <token>');
  console.log('  POST /api/leaderboard/submit  Authorization: Bearer <token>');
  console.log('  GET  /api/leaderboard/fetch?type=total_score');
  console.log('  POST /api/redeem              { code }');
  console.log('  POST /api/events              { name, params, timestamp, sessionId, platform }');
  console.log('  POST /api/save                Authorization: Bearer <token>（存档体 ≤64KB）');
  console.log('  GET  /api/save                Authorization: Bearer <token>');
  console.log('  GET  /api/health');
});
