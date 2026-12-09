/**
 * V3.0 C2：活动材料兑换 UI
 * - 兑换目录来自 events.json 的 exchange[]
 * - 视图组装：持有量 / 可兑换 / 奖励文案
 * - 兑换成功扣料入账；材料不足失败
 * - 活动结束后材料保留仍可兑换（PRD §12.3）
 */
import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest';
import { GameSession } from '../src/ui/app-flow.ts';
import { MemoryStorage, SaveManager } from '../src/core/save/index.ts';
import { listEventExchanges } from '../src/core/event/index.ts';
import { buildEventExchangeView } from '../src/ui/view-models.ts';

/** 星际庆典活动进行中 */
const ACTIVE_TIME = new Date('2027-01-15T00:00:00+08:00');

function makeSession(): { session: GameSession; save: SaveManager } {
  const save = new SaveManager(new MemoryStorage());
  return { session: new GameSession(save), save };
}

describe('活动材料兑换 · 目录', () => {
  it('listEventExchanges 返回活动配置的兑换项', () => {
    const list = listEventExchanges('new_year_2027');
    expect(list.length).toBeGreaterThan(0);
    expect(list[0]!.material).toBe('festival_token');
    expect(list[0]!.cost).toBeGreaterThan(0);
    expect(list[0]!.reward).toBeTruthy();
  });

  it('未知活动返回空数组', () => {
    expect(listEventExchanges('none')).toEqual([]);
  });
});

describe('活动材料兑换 · 视图组装', () => {
  it('持有量、可兑换判定与奖励文案', () => {
    const save = new SaveManager(new MemoryStorage());
    save.mutate((d) => {
      d.events.materials.festival_token = 10;
    });
    const view = buildEventExchangeView('new_year_2027', save.snapshot.events);
    expect(view.length).toBeGreaterThan(0);

    const cheap = view.find((v) => v.cost <= 10);
    expect(cheap).toBeTruthy();
    expect(cheap!.have).toBe(10);
    expect(cheap!.affordable).toBe(true);
    expect(cheap!.rewardText).toContain('×');

    const expensive = view.find((v) => v.cost > 10);
    expect(expensive).toBeTruthy();
    expect(expensive!.affordable).toBe(false);
  });

  it('无材料时全部不可兑换', () => {
    const save = new SaveManager(new MemoryStorage());
    const view = buildEventExchangeView('new_year_2027', save.snapshot.events);
    expect(view.every((v) => v.have === 0 && !v.affordable)).toBe(true);
  });
});

describe('活动材料兑换 · 会话操作', () => {
  beforeEach(() => vi.setSystemTime(ACTIVE_TIME));
  afterEach(() => vi.useRealTimers());

  it('兑换成功：扣料 + 货币入账 + 写盘', () => {
    const { session, save } = makeSession();
    save.mutate((d) => {
      d.events.materials.festival_token = 10;
    });

    const r = session.exchangeEvent('new_year_2027', 'exchange_coin');
    expect(r.success).toBe(true);
    expect(save.snapshot.events.materials.festival_token).toBe(0);
    expect(save.snapshot.currencies.starCoin).toBeGreaterThan(0);
  });

  it('材料不足兑换失败', () => {
    const { session, save } = makeSession();
    const r = session.exchangeEvent('new_year_2027', 'exchange_coin');
    expect(r.success).toBe(false);
    expect(r.error).toBeTruthy();
    expect(save.snapshot.events.materials.festival_token).toBeUndefined();
    expect(save.snapshot.currencies.starCoin).toBe(0);
  });

  it('兑换项不存在时失败', () => {
    const { session } = makeSession();
    const r = session.exchangeEvent('new_year_2027', 'exchange_none');
    expect(r.success).toBe(false);
  });

  it('活动结束后材料仍可兑换（往期兑换）', () => {
    vi.setSystemTime(new Date('2027-03-01T00:00:00+08:00'));
    const { session, save } = makeSession();
    save.mutate((d) => {
      d.events.materials.spring_token = 15;
    });
    const r = session.exchangeEvent('spring_festival_2027', 'exchange_coin');
    expect(r.success).toBe(true);
    expect(save.snapshot.events.materials.spring_token).toBe(0);
  });
});
