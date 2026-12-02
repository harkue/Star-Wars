import { describe, expect, it } from 'vitest';
import {
  addEventMaterial,
  claimEventLoginGift,
  createEventState,
  eventPhase,
  eventThemeFor,
  exchangeEventMaterial,
  getEventConfig,
  listEventStages,
  listEvents,
  listPastShop,
  todayKey,
} from '../src/core/event/index.ts';

describe('活动配置（PRD §12.3）', () => {
  it('至少配置 1 个活动', () => {
    expect(getEventConfig().events.length).toBeGreaterThan(0);
  });

  it('每个活动含主题、关卡、皮肤与登录赠送', () => {
    for (const e of getEventConfig().events) {
      expect(e.theme).toBeDefined();
      expect(e.stages.length).toBeGreaterThan(0);
      expect(e.skins.length).toBeGreaterThan(0);
      expect(e.loginGift.skinId).toBeTruthy();
      expect(e.previewDays).toBeGreaterThan(0);
    }
  });

  it('活动周期 4–6 周', () => {
    for (const e of getEventConfig().events) {
      const start = new Date(`${e.startDate}T00:00:00Z`).getTime();
      const end = new Date(`${e.endDate}T00:00:00Z`).getTime();
      const days = (end - start) / 86400000;
      expect(days, `${e.name} 周期 ${days} 天`).toBeGreaterThanOrEqual(28);
      expect(days, `${e.name} 周期 ${days} 天`).toBeLessThanOrEqual(42);
    }
  });

  it('已结束活动有往期商店条目', () => {
    for (const e of getEventConfig().events) {
      expect(e.pastShopItems.length).toBeGreaterThan(0);
    }
  });
});

describe('活动阶段判定', () => {
  const event = getEventConfig().events[0]!;

  it('开始前为预告', () => {
    const before = new Date(`${event.startDate}T00:00:00Z`);
    before.setUTCDate(before.getUTCDate() - event.previewDays - 3);
    expect(eventPhase(event, before)).toBe('upcoming');
  });

  it('预告期内仍为预告', () => {
    const inPreview = new Date(`${event.startDate}T00:00:00Z`);
    inPreview.setUTCDate(inPreview.getUTCDate() - 1);
    expect(eventPhase(event, inPreview)).toBe('upcoming');
  });

  it('活动期内为进行中', () => {
    const during = new Date(`${event.startDate}T00:00:00Z`);
    during.setUTCDate(during.getUTCDate() + 3);
    expect(eventPhase(event, during)).toBe('active');
  });

  it('结束后为已结束', () => {
    const after = new Date(`${event.endDate}T00:00:00Z`);
    after.setUTCDate(after.getUTCDate() + 1);
    expect(eventPhase(event, after)).toBe('ended');
  });

  it('日期按 UTC+8 计算', () => {
    // UTC 2026-12-01 23:00 → UTC+8 已是 12-02
    expect(todayKey(new Date('2026-12-01T23:00:00Z'))).toBe('2026-12-02');
  });
});

describe('活动列表与往期商店', () => {
  it('列表只含预告与进行中的活动', () => {
    const state = createEventState();
    const list = listEvents(state, new Date('2026-12-01T10:00:00Z'));
    for (const e of list) {
      expect(['upcoming', 'active']).toContain(e.phase);
    }
  });

  it('进行中的活动显示剩余天数', () => {
    const state = createEventState();
    const event = getEventConfig().events[0]!;
    const during = new Date(`${event.startDate}T00:00:00Z`);
    during.setUTCDate(during.getUTCDate() + 2);
    const found = listEvents(state, during).find((e) => e.config.id === event.id);
    expect(found).toBeDefined();
    expect(found!.daysRemaining).toBeGreaterThan(0);
  });

  it('往期商店包含已结束活动的皮肤', () => {
    const past = listPastShop();
    expect(past.length).toBeGreaterThan(0);
    for (const item of past) {
      expect(item.eventId).toBeTruthy();
      expect(item.price).toBeGreaterThan(0);
    }
  });

  it('往期商店价格高于活动期（限时稀缺溢价）', () => {
    for (const event of getEventConfig().events) {
      const active = event.skins[0];
      const past = event.pastShopItems[0];
      if (!active || !past) continue;
      expect(past.price, `${event.name} 往期价应不低于活动价`).toBeGreaterThanOrEqual(
        active.price,
      );
    }
  });
});

describe('活动登录赠送', () => {
  it('进行中可领取', () => {
    const state = createEventState();
    const event = getEventConfig().events[0]!;
    const during = new Date(`${event.startDate}T00:00:00Z`);
    during.setUTCDate(during.getUTCDate() + 1);
    const r = claimEventLoginGift(state, event.id, during);
    expect(r.success).toBe(true);
    expect(r.skinId).toBe(event.loginGift.skinId);
    expect(state.claimedGifts).toContain(event.id);
    expect(state.ownedEventSkins).toContain(event.loginGift.skinId);
  });

  it('不能重复领取', () => {
    const state = createEventState();
    const event = getEventConfig().events[0]!;
    const during = new Date(`${event.startDate}T00:00:00Z`);
    during.setUTCDate(during.getUTCDate() + 1);
    claimEventLoginGift(state, event.id, during);
    const second = claimEventLoginGift(state, event.id, during);
    expect(second.success).toBe(false);
  });

  it('活动未开始不能领取', () => {
    const state = createEventState();
    const event = getEventConfig().events[0]!;
    const before = new Date(`${event.startDate}T00:00:00Z`);
    before.setUTCDate(before.getUTCDate() - 10);
    const r = claimEventLoginGift(state, event.id, before);
    expect(r.success).toBe(false);
  });

  it('登录赠送含活动材料', () => {
    const state = createEventState();
    const event = getEventConfig().events[0]!;
    const during = new Date(`${event.startDate}T00:00:00Z`);
    during.setUTCDate(during.getUTCDate() + 1);
    claimEventLoginGift(state, event.id, during);
    for (const [material, amount] of Object.entries(event.loginGift.materials)) {
      expect(state.materials[material]).toBe(amount);
    }
  });
});

describe('活动专属关卡与材料', () => {
  it('列出活动关卡', () => {
    const event = getEventConfig().events[0]!;
    const stages = listEventStages(event.id);
    expect(stages.length).toBeGreaterThan(0);
    expect(stages[0]!.baseStage).toBeTruthy();
  });

  it('材料可累计与兑换', () => {
    const state = createEventState();
    addEventMaterial(state, 'festival_token', 15);
    expect(state.materials.festival_token).toBe(15);

    const r = exchangeEventMaterial(state, 'festival_token', 10, {
      skinId: 'skin_event_new_year_falcon',
    });
    expect(r.success).toBe(true);
    expect(state.materials.festival_token).toBe(5);
    expect(state.ownedEventSkins).toContain('skin_event_new_year_falcon');
  });

  it('材料不足时兑换失败', () => {
    const state = createEventState();
    addEventMaterial(state, 'festival_token', 3);
    const r = exchangeEventMaterial(state, 'festival_token', 10, {});
    expect(r.success).toBe(false);
    expect(state.materials.festival_token).toBe(3);
  });

  it('活动期内活动关卡有主题装饰', () => {
    const event = getEventConfig().events[0]!;
    const during = new Date(`${event.startDate}T00:00:00Z`);
    during.setUTCDate(during.getUTCDate() + 1);
    const theme = eventThemeFor(event.stages[0]!.baseStage, during);
    expect(theme).not.toBeNull();
    expect(theme!.backgroundLocation).toBeTruthy();
  });

  it('非活动关卡无主题装饰', () => {
    const during = new Date('2026-12-01T10:00:00Z');
    expect(eventThemeFor('1-1', during)).toBeNull();
  });
});
