import { describe, expect, it } from 'vitest';
import {
  WEEKLY_STREAK_BONUS,
  WEEKLY_STREAK_BONUS_WEEKS,
  applyBattleToWeekly,
  claimWeeklyChallenge,
  ensureWeeklyChallenge,
  weekStartOf,
} from '../src/core/stage/daily-challenge.ts';
import type { WeeklyChallengeState } from '../src/core/stage/daily-challenge.ts';
import { listShop, purchase } from '../src/core/shop/index.ts';
import { createDefaultSave } from '../src/core/save/index.ts';
import type { SaveData } from '../src/core/save/index.ts';

function freshWeekly(): WeeklyChallengeState {
  return { weekStart: '', task: null, claimed: false, streak: 0, lastWeekCompleted: false };
}

describe('周挑战周期（PRD §18.2）', () => {
  it('周一为一周起点', () => {
    // 2026-12-01 是周二，其所属周的周一应为 2026-11-30
    expect(weekStartOf(new Date('2026-12-01T10:00:00Z'))).toBe('2026-11-30');
    // 周一自身
    expect(weekStartOf(new Date('2026-11-30T10:00:00Z'))).toBe('2026-11-30');
    // 周日属于上一个周一开始的那周
    expect(weekStartOf(new Date('2026-12-06T10:00:00Z'))).toBe('2026-11-30');
  });

  it('首次调用生成任务', () => {
    const w = freshWeekly();
    ensureWeeklyChallenge(w, new Date('2026-12-01T10:00:00Z'), 3);
    expect(w.task).not.toBeNull();
    expect(w.weekStart).toBe('2026-11-30');
  });

  it('同周内重复调用不重新生成', () => {
    const w = freshWeekly();
    ensureWeeklyChallenge(w, new Date('2026-12-01T10:00:00Z'), 3);
    const firstId = w.task!.id;
    ensureWeeklyChallenge(w, new Date('2026-12-03T10:00:00Z'), 3);
    expect(w.task!.id).toBe(firstId);
  });

  it('跨周重置任务', () => {
    const w = freshWeekly();
    ensureWeeklyChallenge(w, new Date('2026-12-01T10:00:00Z'), 3);
    const firstId = w.task!.id;
    ensureWeeklyChallenge(w, new Date('2026-12-08T10:00:00Z'), 3);
    expect(w.task!.id).not.toBe(firstId);
    expect(w.weekStart).toBe('2026-12-07');
  });
});

describe('周挑战连续周数', () => {
  it('上一周完成则连续 +1', () => {
    const w = freshWeekly();
    ensureWeeklyChallenge(w, new Date('2026-12-01T10:00:00Z'), 3);
    w.lastWeekCompleted = true;
    ensureWeeklyChallenge(w, new Date('2026-12-08T10:00:00Z'), 3);
    expect(w.streak).toBe(1);
  });

  it('上一周未完成则连续归零', () => {
    const w = freshWeekly();
    ensureWeeklyChallenge(w, new Date('2026-12-01T10:00:00Z'), 3);
    w.lastWeekCompleted = false;
    ensureWeeklyChallenge(w, new Date('2026-12-08T10:00:00Z'), 3);
    expect(w.streak).toBe(0);
  });
});

describe('周挑战任务与奖励', () => {
  it('无伤通关完成任务', () => {
    const w = freshWeekly();
    ensureWeeklyChallenge(w, new Date('2026-12-01T10:00:00Z'), 3);
    const done = applyBattleToWeekly(w, {
      stageId: '1-3', victory: true, damageTaken: 0,
      kills: 10, graze: 20, maxCombo: 15,
    });
    expect(done).toBe(true);
    expect(w.task!.completed).toBe(true);
  });

  it('受伤则不完成', () => {
    const w = freshWeekly();
    ensureWeeklyChallenge(w, new Date('2026-12-01T10:00:00Z'), 3);
    const done = applyBattleToWeekly(w, {
      stageId: '1-3', victory: true, damageTaken: 30,
      kills: 10, graze: 20, maxCombo: 15,
    });
    expect(done).toBe(false);
  });

  it('完成后可领取奖励', () => {
    const w = freshWeekly();
    ensureWeeklyChallenge(w, new Date('2026-12-01T10:00:00Z'), 3);
    applyBattleToWeekly(w, {
      stageId: '1-3', victory: true, damageTaken: 0,
      kills: 10, graze: 20, maxCombo: 15,
    });
    const r = claimWeeklyChallenge(w);
    expect(r.success).toBe(true);
    expect(r.rewards!.starCoin).toBe(3000);
    expect(r.rewards!.skinShard).toBe(10);
  });

  it('不能重复领取', () => {
    const w = freshWeekly();
    ensureWeeklyChallenge(w, new Date('2026-12-01T10:00:00Z'), 3);
    applyBattleToWeekly(w, {
      stageId: '1-3', victory: true, damageTaken: 0,
      kills: 10, graze: 20, maxCombo: 15,
    });
    claimWeeklyChallenge(w);
    const second = claimWeeklyChallenge(w);
    expect(second.success).toBe(false);
  });

  it('连续 4 周额外奖励碎片', () => {
    const w = freshWeekly();
    ensureWeeklyChallenge(w, new Date('2026-12-01T10:00:00Z'), 3);
    w.streak = WEEKLY_STREAK_BONUS_WEEKS - 1;
    applyBattleToWeekly(w, {
      stageId: '1-3', victory: true, damageTaken: 0,
      kills: 10, graze: 20, maxCombo: 15,
    });
    const r = claimWeeklyChallenge(w);
    expect(r.rewards!.skinShard).toBe(10 + WEEKLY_STREAK_BONUS.skinShard);
  });

  it('未完成不能领取', () => {
    const w = freshWeekly();
    ensureWeeklyChallenge(w, new Date('2026-12-01T10:00:00Z'), 3);
    const r = claimWeeklyChallenge(w);
    expect(r.success).toBe(false);
  });
});

describe('皮肤碎片兑换闭环（PRD §12.4）', () => {
  function makeSave(): SaveData {
    const save = createDefaultSave();
    save.ships = {
      falcon: { unlocked: true, equippedSkin: 'default', modules: [], level: 1, breakthrough: 0, weaponMode: 'standard' },
    };
    save.currencies.starCoin = 100000;
    save.currencies.skinShard = 100;
    return save;
  }

  it('常规皮肤支持碎片兑换', () => {
    const shop = listShop(makeSave(), 'falcon');
    const blue = shop.find((e) => e.id === 'falcon_blue_white');
    expect(blue).toBeDefined();
    expect(blue!.purchasable).toBe(true);
  });

  it('碎片充足时优先用碎片购买', () => {
    const save = makeSave();
    const shardsBefore = save.currencies.skinShard;
    const coinsBefore = save.currencies.starCoin;
    const r = purchase(save, 'falcon_blue_white');
    expect(r.success).toBe(true);
    expect(save.currencies.skinShard).toBe(shardsBefore - 12);
    expect(save.currencies.starCoin).toBe(coinsBefore);
  });

  it('碎片不足时用星币购买', () => {
    const save = makeSave();
    save.currencies.skinShard = 3;
    const shardsBefore = save.currencies.skinShard;
    const coinsBefore = save.currencies.starCoin;
    const r = purchase(save, 'falcon_blue_white');
    expect(r.success).toBe(true);
    expect(save.currencies.skinShard).toBe(shardsBefore);
    expect(save.currencies.starCoin).toBe(coinsBefore - 6000);
  });

  it('两种货币都不足时购买失败', () => {
    const save = makeSave();
    save.currencies.skinShard = 0;
    save.currencies.starCoin = 100;
    const r = purchase(save, 'falcon_blue_white');
    expect(r.success).toBe(false);
  });

  it('稀有皮肤仅用碎片兑换', () => {
    const save = makeSave();
    const shardsBefore = save.currencies.skinShard;
    const r = purchase(save, 'falcon_victory');
    expect(r.success).toBe(true);
    expect(save.currencies.skinShard).toBe(shardsBefore - 30);
  });
});
