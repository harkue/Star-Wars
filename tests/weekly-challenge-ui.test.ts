/**
 * V3.0 E2：周挑战领取 UI（会话层）
 * - weeklyChallengeState 生成任务/跨周刷新/连续周数展示
 * - claimWeekly 成功入账（星币/晶体/碎片）+ 写盘
 * - 未完成 / 已领取时领取失败
 * - 连续 4 周额外碎片 ×30 入账
 */
import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest';
import { GameSession } from '../src/ui/app-flow.ts';
import { MemoryStorage, SaveManager } from '../src/core/save/index.ts';
import { applyBattleToWeekly } from '../src/core/stage/daily-challenge.ts';
import { WEEKLY_STREAK_BONUS_WEEKS } from '../src/core/stage/daily-challenge.ts';

/** 2026-12-09（周三），所在周周一为 2026-12-07 */
const NOW = new Date('2026-12-09T10:00:00+08:00');

function makeSession(): { session: GameSession; save: SaveManager } {
  const save = new SaveManager(new MemoryStorage());
  return { session: new GameSession(save), save };
}

/** 无伤通关一局，推进周挑战任务 */
function winNoDamage(session: GameSession): void {
  applyBattleToWeekly(session.weekly, {
    stageId: '1-1', victory: true, damageTaken: 0, kills: 10, graze: 20, maxCombo: 15,
  });
}

describe('周挑战 UI · 状态', () => {
  beforeEach(() => vi.setSystemTime(NOW));
  afterEach(() => vi.useRealTimers());

  it('weeklyChallengeState 生成任务并带连续周数', () => {
    const { session } = makeSession();
    const weekly = session.weeklyChallengeState();
    expect(weekly.task).not.toBeNull();
    expect(weekly.weekStart).toBe('2026-12-07');
    expect(weekly.claimed).toBe(false);
    expect(weekly.streak).toBe(0);
  });

  it('同周内重复调用不重置进度', () => {
    const { session } = makeSession();
    session.weeklyChallengeState();
    winNoDamage(session);
    const weekly = session.weeklyChallengeState();
    expect(weekly.task!.completed).toBe(true);
  });
});

describe('周挑战 UI · 领取', () => {
  beforeEach(() => vi.setSystemTime(NOW));
  afterEach(() => vi.useRealTimers());

  it('完成任务后领取：奖励入账并写盘', () => {
    const { session, save } = makeSession();
    session.weeklyChallengeState();
    winNoDamage(session);

    const coinsBefore = save.snapshot.currencies.starCoin;
    const crystalBefore = save.snapshot.currencies.crystal;
    const shardBefore = save.snapshot.currencies.skinShard;

    const r = session.claimWeekly();
    expect(r.success).toBe(true);
    expect(r.rewards).toEqual({ starCoin: 3000, alloy: 200, crystal: 5, skinShard: 10 });
    expect(save.snapshot.currencies.starCoin).toBe(coinsBefore + 3000);
    expect(save.snapshot.currencies.crystal).toBe(crystalBefore + 5);
    expect(save.snapshot.currencies.skinShard).toBe(shardBefore + 10);
    expect(session.weeklyChallengeState().claimed).toBe(true);
  });

  it('未完成不能领取', () => {
    const { session } = makeSession();
    session.weeklyChallengeState();
    const r = session.claimWeekly();
    expect(r.success).toBe(false);
    expect(r.error).toBeTruthy();
  });

  it('不能重复领取', () => {
    const { session } = makeSession();
    session.weeklyChallengeState();
    winNoDamage(session);
    expect(session.claimWeekly().success).toBe(true);
    const second = session.claimWeekly();
    expect(second.success).toBe(false);
  });

  it(`连续 ${WEEKLY_STREAK_BONUS_WEEKS} 周额外奖励碎片入账`, () => {
    const { session } = makeSession();
    session.weeklyChallengeState();
    session.weekly.streak = WEEKLY_STREAK_BONUS_WEEKS - 1;
    winNoDamage(session);

    const shardBefore = session.save.snapshot.currencies.skinShard;
    const r = session.claimWeekly();
    expect(r.success).toBe(true);
    expect(r.rewards!.skinShard).toBe(10 + 30);
    expect(session.save.snapshot.currencies.skinShard).toBe(shardBefore + 40);
  });
});
