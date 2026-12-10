/**
 * 数据埋点
 * PRD §16.3：统一 `track(event, params)` 接口，事件名集中定义，避免散落上报。
 * PRD §13.7：兑换相关埋点（曝光/点击/输入字数/请求次数/成功失败分布/异常告警）。
 *
 * 设计要点：
 * - 事件名集中定义（EVENTS），避免各处硬编码字符串
 * - Transport 可插拔：内存（测试）/ 控制台（调试）/ HTTP（生产）
 * - 采集失败绝不影响主流程（埋点不能阻塞游戏）
 * - 本地缓存与补传：离线时缓存，联网后补传
 */
import type { SaveData } from '../save/index.ts';

/** 埋点事件名（集中定义，PRD §16.3） */
export const EVENTS = {
  // ── 启动与生命周期 ──
  APP_LAUNCH: 'app_launch',
  APP_FOREGROUND: 'app_foreground',
  APP_BACKGROUND: 'app_background',

  // ── 主菜单 ──
  MAIN_MENU_SHOW: 'main_menu_show',
  MAIN_MENU_PLAY_CLICK: 'main_menu_play_click',
  MAIN_MENU_SHIPYARD_CLICK: 'main_menu_shipyard_click',
  MAIN_MENU_COLLECTION_CLICK: 'main_menu_collection_click',

  // ── 关卡选择 ──
  STAGE_MAP_SHOW: 'stage_map_show',
  STAGE_SELECT: 'stage_select',
  STAGE_LOCKED_CLICK: 'stage_locked_click',

  // ── 舰船坞 ──
  SHIPYARD_SHOW: 'shipyard_show',
  SHIP_SELECT: 'ship_select',
  LOADOUT_CHANGE: 'loadout_change',
  /** 舰船突破（V3.0 A1） */
  SHIP_BREAKTHROUGH_CLICK: 'ship_breakthrough_click',
  SHIP_BREAKTHROUGH_RESULT: 'ship_breakthrough_result',

  // ── 战斗 ──
  BATTLE_START: 'battle_start',
  BATTLE_END: 'battle_end',
  BATTLE_QUIT: 'battle_quit',
  SKILL_USE: 'skill_use',
  PLAYER_DEATH: 'player_death',
  TUTORIAL_STEP: 'tutorial_step',
  TUTORIAL_SKIP: 'tutorial_skip',

  // ── 结算 ──
  RESULT_SHOW: 'result_show',
  RESULT_RETRY: 'result_retry',
  RESULT_SHARE: 'result_share',

  // ── 商店与兑换码（PRD §13.7）──
  SHOP_SHOW: 'shop_show',
  SHOP_PURCHASE_CLICK: 'shop_purchase_click',
  SHOP_PURCHASE_RESULT: 'shop_purchase_result',
  SHOP_EQUIP_CLICK: 'shop_equip_click',
  SHOP_EQUIP_RESULT: 'shop_equip_result',
  REDEEM_ENTRY_SHOW: 'redeem_entry_show',
  REDEEM_CLICK: 'redeem_click',
  REDEEM_INPUT_LENGTH: 'redeem_input_length',
  REDEEM_REQUEST: 'redeem_request',
  REDEEM_RESULT: 'redeem_result',
  REDEEM_ABNORMAL: 'redeem_abnormal',

  // ── 签到与每日挑战 ──
  SIGNIN_SHOW: 'signin_show',
  SIGNIN_CLAIM: 'signin_claim',
  DAILY_CHALLENGE_SHOW: 'daily_challenge_show',
  DAILY_TASK_COMPLETE: 'daily_task_complete',
  DAILY_TASK_CLAIM: 'daily_task_claim',

  // ── 成就（V4.0 F1） ──
  ACHIEVEMENT_SHOW: 'achievement_show',
  ACHIEVEMENT_CLAIM: 'achievement_claim',

  // ── 赛季通行证（V4.0 F2） ──
  BATTLE_PASS_SHOW: 'battle_pass_show',
  BATTLE_PASS_PURCHASE: 'battle_pass_purchase',
  BATTLE_PASS_CLAIM: 'battle_pass_claim',

  // ── 节日活动 ──
  EVENTS_SHOW: 'events_show',
  EVENT_GIFT_CLAIM: 'event_gift_claim',
  EVENT_EXCHANGE: 'event_exchange',
  EVENT_SKIN_PURCHASE: 'event_skin_purchase',

  // ── 排行榜 ──
  LEADERBOARD_SHOW: 'leaderboard_show',
  LEADERBOARD_REPORT: 'leaderboard_report',
  LEADERBOARD_REPORT_RESULT: 'leaderboard_report_result',

  // ── 设置 ──
  SETTINGS_SHOW: 'settings_show',

  // ── 扫荡 ──
  SWEEP_CLICK: 'sweep_click',
  SWEEP_RESULT: 'sweep_result',

  // ── 图鉴 ──
  COLLECTION_SHOW: 'collection_show',
} as const;

/** 事件名类型 */
export type EventName = (typeof EVENTS)[keyof typeof EVENTS];

/** 埋点参数 */
export type EventParams = Record<string, string | number | boolean | undefined>;

/** 埋点记录 */
export interface TrackedEvent {
  name: EventName;
  params: EventParams;
  timestamp: number;
  /** 会话 ID */
  sessionId: string;
  /** 平台 */
  platform: string;
}

/** Transport 接口（可插拔） */
export interface Transport {
  send(event: TrackedEvent): void | Promise<void>;
}

/** 内存 Transport（测试用） */
export class MemoryTransport implements Transport {
  readonly events: TrackedEvent[] = [];

  send(event: TrackedEvent): void {
    this.events.push(event);
  }

  /** 按事件名筛选 */
  filter(name: EventName): TrackedEvent[] {
    return this.events.filter((e) => e.name === name);
  }

  /** 清空 */
  clear(): void {
    this.events.length = 0;
  }
}

/** 控制台 Transport（调试） */
export class ConsoleTransport implements Transport {
  send(event: TrackedEvent): void {
    console.log(`[track] ${event.name}`, event.params);
  }
}

/** HTTP Transport（生产） */
export class HttpTransport implements Transport {
  private readonly endpoint: string;
  private readonly getToken: () => string | null;
  private readonly timeoutMs: number;

  constructor(
    endpoint: string,
    getToken: () => string | null = () => null,
    timeoutMs = 5000,
  ) {
    this.endpoint = endpoint;
    this.getToken = getToken;
    this.timeoutMs = timeoutMs;
  }

  async send(event: TrackedEvent): Promise<void> {
    const token = this.getToken();
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.timeoutMs);
    try {
      await fetch(this.endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify(event),
        signal: controller.signal,
      });
    } catch {
      // 埋点失败不影响主流程
    } finally {
      clearTimeout(timer);
    }
  }
}

/** 埋点管理器 */
export class Analytics {
  private transport: Transport | null = null;
  private readonly queue: TrackedEvent[] = [];
  private sessionId: string;
  private platform: string;
  /** 累计上报数（用于自检） */
  private sentCount = 0;
  /** 定期补传计时器（失败重试依赖 flush 重发队列） */
  private flushTimer: ReturnType<typeof setInterval> | null = null;

  constructor(
    sessionId = `s_${Date.now().toString(36)}`,
    platform = 'unknown',
  ) {
    this.sessionId = sessionId;
    this.platform = platform;
  }

  /** 绑定上报通道 */
  setTransport(transport: Transport | null): void {
    this.transport = transport;
    if (transport) this.flush();
  }

  /**
   * 上报事件（统一入口）
   * @param name 事件名（用 EVENTS 常量，避免硬编码）
   * @param params 参数
   */
  track(name: EventName, params: EventParams = {}): void {
    const event: TrackedEvent = {
      name,
      params,
      timestamp: Date.now(),
      sessionId: this.sessionId,
      platform: this.platform,
    };
    this.sentCount += 1;

    if (!this.transport) {
      // 无通道：缓存，联网后补传
      this.queue.push(event);
      if (this.queue.length > 200) this.queue.shift();
      return;
    }
    try {
      const result = this.transport.send(event);
      if (result instanceof Promise) {
        result.catch(() => {
          // 上报失败：缓存补传
          this.queue.push(event);
        });
      }
    } catch {
      this.queue.push(event);
    }
  }

  /** 补传缓存事件 */
  flush(): void {
    if (!this.transport || this.queue.length === 0) return;
    const pending = this.queue.splice(0, this.queue.length);
    for (const event of pending) {
      try {
        const result = this.transport.send(event);
        if (result instanceof Promise) result.catch(() => this.queue.push(event));
      } catch {
        this.queue.push(event);
      }
    }
  }

  /**
   * 启动定期补传（PRD §16.3：离线缓存事件的失败重试）
   * flush 失败的事件会重新入队，下一个周期自动重试。
   */
  startAutoFlush(intervalMs = 30_000): void {
    this.stopAutoFlush();
    this.flushTimer = setInterval(() => this.flush(), intervalMs);
  }

  /** 停止定期补传（页面卸载/组件销毁前调用） */
  stopAutoFlush(): void {
    if (this.flushTimer !== null) {
      clearInterval(this.flushTimer);
      this.flushTimer = null;
    }
  }

  /** 待补传事件数 */
  get pendingCount(): number {
    return this.queue.length;
  }

  /** 累计上报数 */
  get count(): number {
    return this.sentCount;
  }

  /** 当前会话 ID */
  get session(): string {
    return this.sessionId;
  }
}

/** 全局单例（由宿主在启动时初始化） */
let globalAnalytics: Analytics = new Analytics();

/** 初始化全局埋点 */
export function initAnalytics(options: {
  sessionId?: string;
  platform?: string;
  transport?: Transport | null;
}): Analytics {
  globalAnalytics = new Analytics(options.sessionId, options.platform);
  globalAnalytics.setTransport(options.transport ?? null);
  return globalAnalytics;
}

/** 全局埋点实例 */
export function getAnalytics(): Analytics {
  return globalAnalytics;
}

/**
 * 统一上报入口（PRD §16.3 要求的最简调用）
 * @example track(EVENTS.BATTLE_START, { stageId: '1-1' })
 */
export function track(name: EventName, params: EventParams = {}): void {
  globalAnalytics.track(name, params);
}

// ── 业务埋点辅助 ──────────────────────────────────────────

/** 记录关卡开始 */
export function trackBattleStart(stageId: string, shipId: string): void {
  track(EVENTS.BATTLE_START, { stageId, shipId });
}

/** 记录关卡结束 */
export function trackBattleEnd(
  stageId: string,
  shipId: string,
  result: {
    victory: boolean;
    elapsed: number;
    kills: number;
    graze: number;
    stars: number;
    score: number;
    failReason?: string;
  },
): void {
  track(EVENTS.BATTLE_END, {
    stageId,
    shipId,
    victory: result.victory,
    elapsed: Math.round(result.elapsed),
    kills: result.kills,
    graze: result.graze,
    stars: result.stars,
    score: result.score,
    failReason: result.failReason,
  });
}

/**
 * 记录兑换码相关行为（PRD §13.7）
 * @param stage 兑换流程阶段
 * @param extra 附加信息
 */
export function trackRedeem(
  stage: 'entry_show' | 'click' | 'input' | 'request' | 'result' | 'abnormal',
  extra: EventParams = {},
): void {
  switch (stage) {
    case 'entry_show':
      track(EVENTS.REDEEM_ENTRY_SHOW, extra);
      break;
    case 'click':
      track(EVENTS.REDEEM_CLICK, extra);
      break;
    case 'input':
      track(EVENTS.REDEEM_INPUT_LENGTH, extra);
      break;
    case 'request':
      track(EVENTS.REDEEM_REQUEST, extra);
      break;
    case 'result':
      track(EVENTS.REDEEM_RESULT, extra);
      break;
    case 'abnormal':
      track(EVENTS.REDEEM_ABNORMAL, extra);
      break;
  }
}

/**
 * 兑换异常检测（PRD §13.7：设备/IP/频次维度）
 * @param history 历史兑换记录
 * @param now 当前时间
 */
export function detectRedeemAbnormal(
  history: { code: string; userId: string; timestamp: number }[],
  now: number = Date.now(),
): { abnormal: boolean; reason?: string } {
  const HOUR = 3600_000;
  const recent = history.filter((h) => now - h.timestamp < HOUR);
  if (recent.length >= 5) {
    return { abnormal: true, reason: 'hourly_limit' };
  }
  const codes = new Set(recent.map((h) => h.code));
  if (codes.size >= 3) {
    return { abnormal: true, reason: 'too_many_codes' };
  }
  return { abnormal: false };
}
