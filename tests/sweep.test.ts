import { describe, expect, it } from 'vitest';
import { loadConfig } from '../src/config/index.ts';
import { createDefaultSave } from '../src/core/save/index.ts';
import type { SaveData } from '../src/core/save/index.ts';
import {
  checkSweepable,
  performBatchSweep,
  performSweep,
  previewSweep,
  sweepRatio,
} from '../src/core/stage/sweep.ts';
import { GameSession } from '../src/ui/app-flow.ts';
import { MemoryStorage, SaveManager } from '../src/core/save/index.ts';
import { buildStageBriefing } from '../src/ui/view-models.ts';

const config = loadConfig();

function clearedSave(stageId = '1-1', tickets = 10): SaveData {
  const save = createDefaultSave();
  save.stages[stageId] = {
    stars: 3,
    bestScore: 9000,
    bestTime: 60,
    cleared: true,
    sweepCount: 0,
  };
  save.currencies.sweepTicket = tickets;
  return save;
}

describe('扫荡产出比例（PRD §5.9）', () => {
  const cfg = { freeFullRuns: 3, decayFactor: 0.6, minRatio: 0.1 };

  it('前 3 次为满额', () => {
    expect(sweepRatio(1, cfg)).toBe(1);
    expect(sweepRatio(2, cfg)).toBe(1);
    expect(sweepRatio(3, cfg)).toBe(1);
  });

  it('第 4 次起按 0.6 衰减', () => {
    expect(sweepRatio(4, cfg)).toBeCloseTo(0.6, 5);
    expect(sweepRatio(5, cfg)).toBeCloseTo(0.36, 5);
  });

  it('不低于 10% 下限', () => {
    expect(sweepRatio(20, cfg)).toBe(0.1);
    expect(sweepRatio(100, cfg)).toBe(0.1);
  });
});

describe('扫荡前置条件', () => {
  it('未通关的关卡不能扫荡', () => {
    const save = createDefaultSave();
    save.currencies.sweepTicket = 10;
    const check = checkSweepable('1-1', save);
    expect(check.ok).toBe(false);
    expect(check.reason).toContain('尚未通关');
  });

  it('扫荡券不足时不能扫荡', () => {
    const save = clearedSave('1-1', 0);
    const check = checkSweepable('1-1', save);
    expect(check.ok).toBe(false);
    expect(check.reason).toContain('扫荡券');
  });

  it('已通关且有券时可扫荡', () => {
    expect(checkSweepable('1-1', clearedSave()).ok).toBe(true);
  });

  it('不存在的关卡不可扫荡', () => {
    expect(checkSweepable('9-9', clearedSave()).ok).toBe(false);
  });
});

describe('扫荡执行', () => {
  it('消耗一张扫荡券', () => {
    const save = clearedSave('1-1', 3);
    const result = performSweep('1-1', save);
    expect(result.success).toBe(true);
    expect(save.currencies.sweepTicket).toBe(2);
  });

  it('按重复挑战产出表发放奖励', () => {
    const save = clearedSave('1-1', 3);
    const expected = config.repeatRewards.get('1-1')!;
    const result = performSweep('1-1', save);
    expect(result.rewards.starCoin).toBe(expected.starCoin);
    expect(result.rewards.alloy).toBe(expected.alloy);
  });

  it('不发放首通专属奖励（晶体、碎片）', () => {
    const save = clearedSave('1-1', 3);
    const result = performSweep('1-1', save);
    expect(result.rewards.crystal).toBe(0);
    expect(result.rewards.skinShard).toBe(0);
  });

  it('扫荡次数累加', () => {
    const save = clearedSave('1-1', 5);
    performSweep('1-1', save);
    expect(save.stages['1-1']!.sweepCount).toBe(1);
    performSweep('1-1', save);
    expect(save.stages['1-1']!.sweepCount).toBe(2);
  });

  it('扫荡不更新成绩（防刷分，PRD §11.4）', () => {
    const save = clearedSave('1-1', 5);
    const stars = save.stages['1-1']!.stars;
    const score = save.stages['1-1']!.bestScore;
    const time = save.stages['1-1']!.bestTime;
    performSweep('1-1', save);
    expect(save.stages['1-1']!.stars).toBe(stars);
    expect(save.stages['1-1']!.bestScore).toBe(score);
    expect(save.stages['1-1']!.bestTime).toBe(time);
  });

  it('产出随次数衰减', () => {
    const save = clearedSave('1-1', 10);
    const first = performSweep('1-1', save);      // 第 1 次：满额
    for (let i = 0; i < 3; i++) performSweep('1-1', save); // 第 2–4 次
    const fifth = performSweep('1-1', save);        // 第 5 次：0.6^2
    expect(fifth.sweepIndex).toBe(5);
    expect(fifth.rewards.starCoin).toBeLessThan(first.rewards.starCoin);
    expect(fifth.ratio).toBeCloseTo(0.36, 5);
  });

  it('扫荡不产出扫荡券（防止自产自销导致无限扫荡）', () => {
    for (const stageId of ['1-1', '1-6', '1-9', '1-10']) {
      const save = clearedSave(stageId, 10);
      const result = performSweep(stageId, save);
      expect(result.rewards.sweepTicket).toBe(0);
      // 净消耗恰好 1 张
      expect(save.currencies.sweepTicket).toBe(9);
    }
  });

  it('未通关时执行失败且不扣券', () => {
    const save = createDefaultSave();
    save.currencies.sweepTicket = 5;
    const result = performSweep('1-1', save);
    expect(result.success).toBe(false);
    expect(save.currencies.sweepTicket).toBe(5);
  });
});

describe('批量扫荡', () => {
  it('券不足时提前中断', () => {
    const save = clearedSave('1-1', 3);
    const results = performBatchSweep('1-1', 10, save);
    expect(results.filter((r) => r.success)).toHaveLength(3);
    expect(results[3]!.success).toBe(false);
    expect(save.currencies.sweepTicket).toBe(0);
  });

  it('批量扫荡累计次数正确', () => {
    const save = clearedSave('1-1', 5);
    performBatchSweep('1-1', 5, save);
    expect(save.stages['1-1']!.sweepCount).toBe(5);
  });
});

describe('扫荡预览', () => {
  it('预览与实际执行一致', () => {
    const save = clearedSave('1-1', 3);
    const preview = previewSweep('1-1', save);
    const result = performSweep('1-1', save);
    expect(preview.rewards.starCoin).toBe(result.rewards.starCoin);
    expect(preview.nextIndex).toBe(result.sweepIndex);
  });

  it('预览不消耗扫荡券', () => {
    const save = clearedSave('1-1', 3);
    previewSweep('1-1', save);
    expect(save.currencies.sweepTicket).toBe(3);
  });

  it('未通关时预览给出原因', () => {
    const save = createDefaultSave();
    save.currencies.sweepTicket = 3;
    const preview = previewSweep('1-1', save);
    expect(preview.ok).toBe(false);
    expect(preview.reason).toBeTruthy();
  });
});

// ── V3.0 E1：扫荡 UI 接线 ──────────────────────────────────

describe('扫荡 · 会话层（session.sweepStage）', () => {
  function makeSession(cleared: boolean, tickets: number): { session: GameSession; save: SaveManager } {
    const save = new SaveManager(new MemoryStorage());
    if (cleared) {
      save.mutate((d) => {
        d.stages['1-1'] = { stars: 3, bestScore: 9000, bestTime: 60, cleared: true, sweepCount: 0 };
        d.currencies.sweepTicket = tickets;
      });
    } else {
      save.mutate((d) => {
        d.currencies.sweepTicket = tickets;
      });
    }
    return { session: new GameSession(save), save };
  }

  it('已通关且有券时扫荡成功', () => {
    const { session, save } = makeSession(true, 3);
    const r = session.sweepStage('1-1');
    expect(r.done).toBe(1);
    expect(save.snapshot.currencies.sweepTicket).toBe(2);
    expect(save.snapshot.currencies.starCoin).toBeGreaterThan(0);
  });

  it('未通关时扫荡失败', () => {
    const { session } = makeSession(false, 3);
    const r = session.sweepStage('1-1');
    expect(r.done).toBe(0);
    expect(r.error).toBeTruthy();
  });

  it('扫荡券不足时扫荡失败', () => {
    const { session } = makeSession(true, 0);
    const r = session.sweepStage('1-1');
    expect(r.done).toBe(0);
    expect(r.error).toBeTruthy();
  });
});

describe('扫荡 · 准备页预览（buildStageBriefing.sweep）', () => {
  it('已通关关卡的 briefing 含 sweep 预览', () => {
    const save = new SaveManager(new MemoryStorage());
    save.mutate((d) => {
      d.stages['1-1'] = { stars: 3, bestScore: 9000, bestTime: 60, cleared: true, sweepCount: 0 };
      d.currencies.sweepTicket = 3;
    });
    const briefing = buildStageBriefing('1-1', save.snapshot);
    expect(briefing.sweep).not.toBeNull();
    expect(briefing.sweep!.ok).toBe(true);
    expect(briefing.sweep!.rewards.starCoin).toBeGreaterThan(0);
  });

  it('未通关关卡的 briefing sweep 为 null', () => {
    const save = new SaveManager(new MemoryStorage());
    const briefing = buildStageBriefing('1-1', save.snapshot);
    expect(briefing.sweep).toBeNull();
  });
});
