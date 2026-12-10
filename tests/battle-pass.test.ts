/**
 * V4.0 F2：赛季通行证
 * - 赛季 ID 边界（42 天周期）
 * - 经验升级曲线
 * - 跨赛季结算：未领付费奖励折星币
 * - addBattleExp 推进
 * - 购买：成功 / 星币不足 / 重复购买
 * - 领取：免费轨连续 / 付费轨需购买 / 等级未达成 / 重复领取
 */
import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest';
import {
  addBattleExp,
  addDailyPerfectExp,
  buildBattlePassView,
  claimPassLevel,
  ensureBattlePassSeason,
  loadBattlePassConfig,
  purchasePass,
  seasonIdOf,
} from '../src/core/battlepass/index.ts';
import { createDefaultSave } from '../src/core/save/index.ts';
import type { SaveData } from '../src/core/save/index.ts';

/** 2026-12-09（赛季锚定 2026-01-05，42 天周期） */
const NOW = new Date('2026-12-09T10:00:00+08:00');

function freshSave(): SaveData {
  return createDefaultSave();
}

describe('赛季通行证 · 赛季与升级', () => {
  beforeEach(() => vi.setSystemTime(NOW));
  afterEach(() => vi.useRealTimers());

  it('赛季 ID 按 42 天周期取整', () => {
    expect(seasonIdOf(new Date('2026-01-05T00:00:00+08:00'))).toBe('2026-01-05');
    expect(seasonIdOf(new Date('2026-02-15T00:00:00+08:00'))).toBe('2026-01-05');
    // 2026-02-16 起进入新赛季
    expect(seasonIdOf(new Date('2026-02-16T00:00:00+08:00'))).toBe('2026-02-16');
  });

  it('ensureBattlePassSeason 初始化当前赛季', () => {
    const save = freshSave();
    ensureBattlePassSeason(save, NOW);
    expect(save.battlePass.seasonId).toBe(seasonIdOf(NOW));
    expect(save.battlePass.level).toBe(1);
    expect(save.battlePass.paid).toBe(false);
  });

  it('通关推进赛季经验并升档', () => {
    const save = freshSave();
    ensureBattlePassSeason(save, NOW);
    const perWin = loadBattlePassConfig().expPerBattle;
    for (let i = 0; i < Math.ceil(loadBattlePassConfig().baseExpPerLevel / perWin) + 2; i++) {
      addBattleExp(save);
    }
    expect(save.battlePass.level).toBeGreaterThanOrEqual(2);
  });

  it('满级封顶', () => {
    const save = freshSave();
    ensureBattlePassSeason(save, NOW);
    addBattleExp(save, 10_000_000);
    expect(save.battlePass.level).toBe(loadBattlePassConfig().maxLevel);
    expect(save.battlePass.exp).toBe(0);
  });

  it('每日全达成推进更多经验', () => {
    const save = freshSave();
    ensureBattlePassSeason(save, NOW);
    const before = save.battlePass.exp;
    addDailyPerfectExp(save);
    expect(save.battlePass.exp).toBe(before + loadBattlePassConfig().expPerDailyPerfect);
  });
});

describe('赛季通行证 · 跨赛季结算', () => {
  it('旧赛季未领付费奖励折星币并重启', () => {
    const save = freshSave();
    // 构造旧赛季：等级 30、未领付费轨
    ensureBattlePassSeason(save, new Date('2026-01-05T00:00:00+08:00'));
    save.battlePass.level = 30;
    save.battlePass.paid = true;
    save.battlePass.claimedPaid = 0;
    const coinsBefore = save.currencies.starCoin;

    // 推进到新赛季（2026-02-16）
    ensureBattlePassSeason(save, new Date('2026-02-16T00:00:00+08:00'));
    expect(save.battlePass.seasonId).toBe('2026-02-16');
    expect(save.battlePass.level).toBe(1);
    expect(save.battlePass.paid).toBe(false);
    // 折星币：旧赛季达成等级内未领付费奖励的 50%
    expect(save.currencies.starCoin).toBeGreaterThan(coinsBefore);
  });
});

describe('赛季通行证 · 购买与领取', () => {
  beforeEach(() => vi.setSystemTime(NOW));
  afterEach(() => vi.useRealTimers());

  it('购买成功扣星币', () => {
    const save = freshSave();
    ensureBattlePassSeason(save, NOW);
    save.currencies.starCoin = 5000;
    const r = purchasePass(save);
    expect(r.success).toBe(true);
    expect(save.battlePass.paid).toBe(true);
    expect(save.currencies.starCoin).toBe(5000 - loadBattlePassConfig().passPrice);
  });

  it('星币不足购买失败', () => {
    const save = freshSave();
    ensureBattlePassSeason(save, NOW);
    save.currencies.starCoin = 100;
    const r = purchasePass(save);
    expect(r.success).toBe(false);
    expect(save.battlePass.paid).toBe(false);
  });

  it('不能重复购买', () => {
    const save = freshSave();
    ensureBattlePassSeason(save, NOW);
    save.currencies.starCoin = 99999;
    purchasePass(save);
    const second = purchasePass(save);
    expect(second.success).toBe(false);
  });

  it('免费轨按条目顺序连续领取', () => {
    const save = freshSave();
    ensureBattlePassSeason(save, NOW);
    save.battlePass.level = 5;
    // Lv1 可领
    const r1 = claimPassLevel(save, 1, 'free');
    expect(r1.success).toBe(true);
    // Lv2、Lv3 按条目顺序连续可领
    expect(claimPassLevel(save, 2, 'free').success).toBe(true);
    expect(claimPassLevel(save, 3, 'free').success).toBe(true);
    // Lv5 可领（中间 Lv4 无奖励自动跳过）
    const r5 = claimPassLevel(save, 5, 'free');
    expect(r5.success).toBe(true);
    // Lv8 未达成（等级不足）
    expect(claimPassLevel(save, 8, 'free').success).toBe(false);
  });

  it('付费轨未购买不能领取', () => {
    const save = freshSave();
    ensureBattlePassSeason(save, NOW);
    save.battlePass.level = 5;
    const r = claimPassLevel(save, 1, 'paid');
    expect(r.success).toBe(false);
    expect(r.error).toBe('未购买通行证');
  });

  it('等级未达成不能领取', () => {
    const save = freshSave();
    ensureBattlePassSeason(save, NOW);
    save.battlePass.level = 1;
    const r = claimPassLevel(save, 5, 'free');
    expect(r.success).toBe(false);
    expect(r.error).toBe('等级未达成');
  });

  it('已领取不能重复', () => {
    const save = freshSave();
    ensureBattlePassSeason(save, NOW);
    save.battlePass.level = 5;
    claimPassLevel(save, 1, 'free');
    const second = claimPassLevel(save, 1, 'free');
    expect(second.success).toBe(false);
  });

  it('视图组装：双轨与进度', () => {
    const save = freshSave();
    ensureBattlePassSeason(save, NOW);
    save.battlePass.level = 5;
    save.battlePass.exp = 100;
    const view = buildBattlePassView(save);
    expect(view.seasonId).toBe(seasonIdOf(NOW));
    expect(view.level).toBe(5);
    expect(view.levelProgress).toBeGreaterThan(0);
    expect(view.levelProgress).toBeLessThanOrEqual(1);
    expect(view.freeTrack.length).toBeGreaterThan(0);
    expect(view.paidTrack.length).toBe(view.freeTrack.length);
    expect(view.paid).toBe(false);
  });
});
