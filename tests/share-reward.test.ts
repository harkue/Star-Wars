import { describe, expect, it } from 'vitest';
import { GameSession } from '../src/ui/app-flow.ts';
import { MemoryStorage, SaveManager, SAVE_SCHEMA_VERSION } from '../src/core/save/index.ts';
import { migrate, createDefaultSave } from '../src/core/save/index.ts';
import { buildResult } from '../src/ui/view-models.ts';
import type { SaveData } from '../src/core/save/index.ts';

function makeSave(): SaveManager {
  return new SaveManager(new MemoryStorage());
}

describe('分享奖励 · 每日首次（V4.0 收尾）', () => {
  it('首次领取成功，发少量材料', () => {
    const session = new GameSession(makeSave());
    const r = session.claimShareReward();
    expect(r.success).toBe(true);
    expect(r.rewards).toEqual({ starCoin: 100, alloy: 30 });
  });

  it('同一自然日再次领取被拒绝', () => {
    const session = new GameSession(makeSave());
    session.claimShareReward();
    const r2 = session.claimShareReward();
    expect(r2.success).toBe(false);
    expect(r2.error).toContain('今日已领取');
  });

  it('不同日可再次领取（模拟日期推进）', () => {
    const save = makeSave();
    const session = new GameSession(save);
    // 首次领取
    expect(session.claimShareReward().success).toBe(true);
    // 模拟跨天：直接改存档日期
    save.mutate((d) => {
      d.share.lastRewardDate = '';
    });
    // 再次领取应成功
    const r2 = session.claimShareReward();
    expect(r2.success).toBe(true);
    expect(r2.rewards).toEqual({ starCoin: 100, alloy: 30 });
  });

  it('奖励入账到货币', () => {
    const save = makeSave();
    const beforeCoin = save.snapshot.currencies.starCoin;
    const beforeAlloy = save.snapshot.currencies.alloy;
    const session = new GameSession(save);
    session.claimShareReward();
    expect(save.snapshot.currencies.starCoin).toBe(beforeCoin + 100);
    expect(save.snapshot.currencies.alloy).toBe(beforeAlloy + 30);
  });
});

describe('存档 schema v12', () => {
  it('默认存档含 share 状态', () => {
    const save = createDefaultSave();
    expect(save.share).toBeDefined();
    expect(save.share.lastRewardDate).toBe('');
  });

  it('v11 存档迁移到 v12 补 share 字段', () => {
    const legacy = createDefaultSave();
    legacy.schema_version = 11;
    delete (legacy as Partial<SaveData>).share;
    const migrated = migrate(legacy as SaveData);
    expect(migrated.schema_version).toBe(SAVE_SCHEMA_VERSION);
    expect(migrated.share.lastRewardDate).toBe('');
  });
});

describe('分享卡含舰型（ResultViewModel.shipName）', () => {
  it('buildResult 填充 shipName', () => {
    const save = makeSave();
    save.mutate((d) => {
      d.selectedShip = 'falcon';
    });
    const vm = buildResult(
      '1-1',
      {
        victory: true,
        elapsed: 60,
        kills: 10,
        eliteKills: 0,
        bossKills: 0,
        graze: 5,
        maxCombo: 3,
        damageTaken: 0,
      },
      { stars: 3, conditions: [] },
      {
        killScore: 100,
        grazeScore: 50,
        comboScore: 30,
        timeScore: 200,
        starBonus: 300,
        total: 680,
      },
      save.snapshot,
      { isFirstClear: true, newBestScore: true, newBestTime: true },
    );
    expect(vm.shipName).toBeTruthy();
    expect(typeof vm.shipName).toBe('string');
  });
});
