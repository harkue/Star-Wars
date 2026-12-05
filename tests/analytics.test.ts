import { describe, expect, it, beforeEach, afterEach, vi } from 'vitest';
import {
  Analytics,
  EVENTS,
  HttpTransport,
  MemoryTransport,
  detectRedeemAbnormal,
  getAnalytics,
  initAnalytics,
  track,
  trackBattleEnd,
  trackBattleStart,
  trackRedeem,
} from '../src/core/analytics/index.ts';
import type { TrackedEvent, Transport } from '../src/core/analytics/index.ts';

/** 前几次 send 抛错、之后成功的 Transport（模拟网络恢复） */
class FlakyTransport implements Transport {
  attempts = 0;
  readonly events: TrackedEvent[] = [];

  constructor(private readonly failTimes = 1) {}

  send(event: TrackedEvent): void {
    this.attempts += 1;
    if (this.attempts <= this.failTimes) throw new Error('network unavailable');
    this.events.push(event);
  }
}

describe('埋点事件名集中定义（PRD §16.3）', () => {
  it('事件名覆盖核心流程', () => {
    for (const key of [
      'APP_LAUNCH',
      'MAIN_MENU_SHOW',
      'STAGE_SELECT',
      'BATTLE_START',
      'BATTLE_END',
      'SKILL_USE',
      'SHOP_PURCHASE_CLICK',
      'REDEEM_REQUEST',
      'SIGNIN_CLAIM',
      'LEADERBOARD_REPORT',
    ]) {
      expect(EVENTS).toHaveProperty(key);
    }
  });

  it('所有事件名符合 snake_case 规范', () => {
    for (const name of Object.values(EVENTS)) {
      expect(name, `${name} 不符合命名规范`).toMatch(/^[a-z][a-z0-9_]*$/);
    }
  });
});

describe('Analytics 核心行为', () => {
  let transport: MemoryTransport;
  let analytics: Analytics;

  beforeEach(() => {
    transport = new MemoryTransport();
    analytics = new Analytics('test_session', 'web');
    analytics.setTransport(transport);
  });

  it('上报事件被 Transport 接收', () => {
    analytics.track(EVENTS.BATTLE_START, { stageId: '1-1' });
    expect(transport.events).toHaveLength(1);
    expect(transport.events[0]!.name).toBe(EVENTS.BATTLE_START);
    expect(transport.events[0]!.params.stageId).toBe('1-1');
  });

  it('记录会话与平台', () => {
    analytics.track(EVENTS.APP_LAUNCH);
    expect(transport.events[0]!.sessionId).toBe('test_session');
    expect(transport.events[0]!.platform).toBe('web');
  });

  it('无 Transport 时缓存事件', () => {
    const a = new Analytics();
    a.track(EVENTS.APP_LAUNCH);
    expect(a.pendingCount).toBe(1);
  });

  it('绑定 Transport 后补传缓存', () => {
    const a = new Analytics();
    a.track(EVENTS.APP_LAUNCH);
    a.track(EVENTS.MAIN_MENU_SHOW);
    const t = new MemoryTransport();
    a.setTransport(t);
    expect(t.events).toHaveLength(2);
    expect(a.pendingCount).toBe(0);
  });

  it('缓存上限防止无限增长', () => {
    const a = new Analytics();
    for (let i = 0; i < 300; i++) a.track(EVENTS.APP_LAUNCH);
    expect(a.pendingCount).toBeLessThanOrEqual(200);
  });

  it('累计上报计数正确', () => {
    analytics.track(EVENTS.APP_LAUNCH);
    analytics.track(EVENTS.MAIN_MENU_SHOW);
    expect(analytics.count).toBe(2);
  });

  it('按事件名筛选', () => {
    analytics.track(EVENTS.BATTLE_START);
    analytics.track(EVENTS.BATTLE_END);
    expect(transport.filter(EVENTS.BATTLE_START)).toHaveLength(1);
    expect(transport.filter(EVENTS.BATTLE_END)).toHaveLength(1);
  });
});

describe('全局 track 入口（PRD §16.3）', () => {
  it('initAnalytics 后全局 track 生效', () => {
    const transport = new MemoryTransport();
    initAnalytics({ sessionId: 'global_test', platform: 'test', transport });
    track(EVENTS.APP_LAUNCH, { from: 'test' });
    expect(transport.events).toHaveLength(1);
    expect(getAnalytics().session).toBe('global_test');
  });
});

describe('业务埋点辅助', () => {
  it('战斗开始埋点带上关卡与舰型', () => {
    const transport = new MemoryTransport();
    initAnalytics({ transport });
    trackBattleStart('1-3', 'falcon');
    const e = transport.events[0]!;
    expect(e.name).toBe(EVENTS.BATTLE_START);
    expect(e.params.stageId).toBe('1-3');
    expect(e.params.shipId).toBe('falcon');
  });

  it('战斗结束埋点带上完整战果', () => {
    const transport = new MemoryTransport();
    initAnalytics({ transport });
    trackBattleEnd('1-1', 'anvil', {
      victory: true,
      elapsed: 62.4,
      kills: 22,
      graze: 45,
      stars: 3,
      score: 4490,
    });
    const e = transport.events[0]!;
    expect(e.name).toBe(EVENTS.BATTLE_END);
    expect(e.params.victory).toBe(true);
    expect(e.params.stars).toBe(3);
    expect(e.params.score).toBe(4490);
    // 用时取整
    expect(e.params.elapsed).toBe(62);
  });

  it('兑换埋点各阶段对应不同事件名', () => {
    const transport = new MemoryTransport();
    initAnalytics({ transport });
    trackRedeem('entry_show');
    trackRedeem('click');
    trackRedeem('input', { length: 6 });
    trackRedeem('request', { code: 'VIP666' });
    trackRedeem('result', { code: 'VIP666', success: true });
    const names = transport.events.map((e) => e.name);
    expect(names).toContain(EVENTS.REDEEM_ENTRY_SHOW);
    expect(names).toContain(EVENTS.REDEEM_CLICK);
    expect(names).toContain(EVENTS.REDEEM_INPUT_LENGTH);
    expect(names).toContain(EVENTS.REDEEM_REQUEST);
    expect(names).toContain(EVENTS.REDEEM_RESULT);
  });
});

describe('兑换异常检测（PRD §13.7）', () => {
  const HOUR = 3600_000;

  it('正常兑换不告警', () => {
    const now = Date.now();
    const history = [
      { code: 'VIP666', userId: 'u1', timestamp: now - 10_000 },
    ];
    expect(detectRedeemAbnormal(history, now).abnormal).toBe(false);
  });

  it('一小时内超过 5 次触发频次告警', () => {
    const now = Date.now();
    const history = Array.from({ length: 5 }, (_, i) => ({
      code: `CODE${i}`,
      userId: 'u1',
      timestamp: now - i * 1000,
    }));
    const r = detectRedeemAbnormal(history, now);
    expect(r.abnormal).toBe(true);
    expect(r.reason).toBe('hourly_limit');
  });

  it('一小时内尝试 3 个不同码触发告警', () => {
    const now = Date.now();
    const history = ['A', 'B', 'C'].map((c, i) => ({
      code: c,
      userId: 'u1',
      timestamp: now - i * 1000,
    }));
    const r = detectRedeemAbnormal(history, now);
    expect(r.abnormal).toBe(true);
    expect(r.reason).toBe('too_many_codes');
  });

  it('超过 1 小时的记录不计入', () => {
    const now = Date.now();
    const history = Array.from({ length: 6 }, (_, i) => ({
      code: `CODE${i}`,
      userId: 'u1',
      timestamp: now - HOUR - i * 1000,
    }));
    expect(detectRedeemAbnormal(history, now).abnormal).toBe(false);
  });
});

describe('HttpTransport 容错', () => {
  it('上报失败不影响调用方', async () => {
    const transport = new HttpTransport('http://127.0.0.1:1/nonexistent');
    const analytics = new Analytics();
    analytics.setTransport(transport);
    // 不应抛出异常
    expect(() =>
      analytics.track(EVENTS.APP_LAUNCH),
    ).not.toThrow();
    await new Promise((r) => setTimeout(r, 50));
  });
});

describe('定期 flush 与失败重试（#56）', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('send 失败的事件入队，由 flush 重试', () => {
    const t = new FlakyTransport(1);
    const a = new Analytics();
    a.setTransport(t);
    a.track(EVENTS.APP_LAUNCH);
    expect(t.events).toHaveLength(0);
    expect(a.pendingCount).toBe(1);
    a.flush();
    expect(t.events).toHaveLength(1);
    expect(a.pendingCount).toBe(0);
  });

  it('startAutoFlush 周期性补传失败事件', () => {
    vi.useFakeTimers();
    const t = new FlakyTransport(1);
    const a = new Analytics();
    a.setTransport(t);
    a.track(EVENTS.APP_LAUNCH);
    expect(a.pendingCount).toBe(1);
    a.startAutoFlush(30_000);
    vi.advanceTimersByTime(30_000);
    expect(t.events).toHaveLength(1);
    expect(a.pendingCount).toBe(0);
    a.stopAutoFlush();
  });

  it('stopAutoFlush 停止后不再周期性补传', () => {
    vi.useFakeTimers();
    const t = new FlakyTransport(1);
    const a = new Analytics();
    a.setTransport(t);
    a.track(EVENTS.APP_LAUNCH);
    a.startAutoFlush(30_000);
    a.stopAutoFlush();
    vi.advanceTimersByTime(120_000);
    expect(a.pendingCount).toBe(1);
    expect(t.events).toHaveLength(0);
  });

  it('事件名覆盖商店装备与设置曝光（#56）', () => {
    expect(EVENTS.SHOP_EQUIP_CLICK).toBe('shop_equip_click');
    expect(EVENTS.SHOP_EQUIP_RESULT).toBe('shop_equip_result');
    expect(EVENTS.SETTINGS_SHOW).toBe('settings_show');
    expect(EVENTS.SHOP_SHOW).toBe('shop_show');
    expect(EVENTS.LEADERBOARD_SHOW).toBe('leaderboard_show');
  });
});
