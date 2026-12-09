/**
 * V3.0 D2：活动限定皮肤购买（活动期主题商店 + 往期商店）
 * - 星币扣减、ownedEventSkins 入账、写盘
 * - 已拥有 / 星币不足 / 条目不存在失败
 */
import { describe, expect, it } from 'vitest';
import { GameSession } from '../src/ui/app-flow.ts';
import { MemoryStorage, SaveManager } from '../src/core/save/index.ts';

function makeSession(starCoin = 0): { session: GameSession; save: SaveManager } {
  const save = new SaveManager(new MemoryStorage());
  if (starCoin > 0) {
    save.mutate((d) => {
      d.currencies.starCoin = starCoin;
    });
  }
  return { session: new GameSession(save), save };
}

describe('活动限定皮肤购买 · 主题商店', () => {
  it('购买成功：扣星币 + 入账 ownedEventSkins', () => {
    const { session, save } = makeSession(20000);
    const r = session.purchaseEventSkin('new_year_2027', 'skin_event_new_year_falcon');
    expect(r.success).toBe(true);
    expect(save.snapshot.currencies.starCoin).toBe(20000 - 12000);
    expect(save.snapshot.events.ownedEventSkins).toContain('skin_event_new_year_falcon');
  });

  it('已拥有时失败', () => {
    const { session, save } = makeSession(99999);
    save.mutate((d) => {
      d.events.ownedEventSkins.push('skin_event_new_year_falcon');
    });
    const r = session.purchaseEventSkin('new_year_2027', 'skin_event_new_year_falcon');
    expect(r.success).toBe(false);
    expect(r.error).toBe('已拥有该皮肤');
  });

  it('星币不足时失败', () => {
    const { session } = makeSession(100);
    const r = session.purchaseEventSkin('new_year_2027', 'skin_event_new_year_falcon');
    expect(r.success).toBe(false);
    expect(r.error).toBe('星币不足');
  });

  it('皮肤不存在时失败', () => {
    const { session } = makeSession(99999);
    const r = session.purchaseEventSkin('new_year_2027', 'skin_none');
    expect(r.success).toBe(false);
    expect(r.error).toBe('皮肤不存在');
  });

  it('活动不存在时失败', () => {
    const { session } = makeSession(99999);
    const r = session.purchaseEventSkin('none', 'skin_event_new_year_falcon');
    expect(r.success).toBe(false);
    expect(r.error).toBe('活动不存在');
  });
});

describe('活动限定皮肤购买 · 价格匹配', () => {
  it('同 ID 条目优先按活动期价格购买（12000）', () => {
    const { session, save } = makeSession(20000);
    const r = session.purchaseEventSkin('new_year_2027', 'skin_event_new_year_falcon');
    expect(r.success).toBe(true);
    expect(save.snapshot.currencies.starCoin).toBe(20000 - 12000);
  });

  it('星币仅够活动期价时购买成功', () => {
    const { session, save } = makeSession(13000);
    const r = session.purchaseEventSkin('new_year_2027', 'skin_event_new_year_falcon');
    expect(r.success).toBe(true);
    expect(save.snapshot.currencies.starCoin).toBe(13000 - 12000);
  });
});
