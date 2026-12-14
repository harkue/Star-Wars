import { describe, expect, it } from 'vitest';
import { createDefaultSave } from '../src/core/save/index.ts';
import type { SaveData } from '../src/core/save/index.ts';
import {
  buildCollection,
  buildMainMenu,
  buildResult,
  buildShipyard,
  buildStageBriefing,
  buildStageSummary,
  OBJECTIVE_LABELS,
} from '../src/ui/view-models.ts';

function saveWith(overrides: Partial<SaveData> = {}): SaveData {
  const base = createDefaultSave();
  return { ...base, ...overrides };
}

/** 构造一份已通关 1-1 ~ 1-5 的存档 */
function progressedSave(): SaveData {
  const save = createDefaultSave();
  for (const id of ['1-1', '1-2', '1-3', '1-4', '1-5']) {
    save.stages[id] = {
      stars: 3,
      bestScore: 5000,
      bestTime: 80,
      cleared: true,
      sweepCount: 0,
    };
  }
  save.selectedShip = 'anvil';
  save.currencies.starCoin = 12345;
  return save;
}

/** 构造一份已通关太阳系与 near-1 的存档 */
function nearClearedSave(): SaveData {
  const save = createDefaultSave();
  for (const id of [
    '1-1', '1-2', '1-3', '1-4', '1-5', '1-6', '1-7', '1-8', '1-9', '1-10', 'near-1',
  ]) {
    save.stages[id] = {
      stars: 3,
      bestScore: 5000,
      bestTime: 80,
      cleared: true,
      sweepCount: 0,
    };
  }
  return save;
}

describe('舰船坞数据组装', () => {
  it('列出全部 6 艘舰船', () => {
    const vm = buildShipyard(saveWith());
    expect(vm.ships).toHaveLength(6);
    expect(vm.unlockedCount).toBe(1);
  });

  it('初始只有猎隼解锁，其余带解锁提示', () => {
    const vm = buildShipyard(saveWith());
    const falcon = vm.ships.find((s) => s.id === 'falcon')!;
    const anvil = vm.ships.find((s) => s.id === 'anvil')!;
    expect(falcon.unlocked).toBe(true);
    expect(falcon.lockHint).toBeUndefined();
    expect(anvil.unlocked).toBe(false);
    expect(anvil.lockHint).toBeTruthy();
  });

  it('通关 1-5 后解锁铁砧', () => {
    const vm = buildShipyard(progressedSave());
    const anvil = vm.ships.find((s) => s.id === 'anvil')!;
    expect(anvil.unlocked).toBe(true);
  });

  it('通关 near-1 后解锁幽影', () => {
    const vm = buildShipyard(nearClearedSave());
    const shade = vm.ships.find((s) => s.id === 'shade')!;
    expect(shade.unlocked).toBe(true);
    expect(shade.lockHint).toBeUndefined();
    expect(vm.unlockedCount).toBe(5);
  });

  it('属性摘要含总承伤与 DPS', () => {
    const vm = buildShipyard(progressedSave());
    const falcon = vm.ships.find((s) => s.id === 'falcon')!;
    // 100 装甲 + 40 护盾 = 140
    expect(falcon.stats.durability).toBe(140);
    expect(falcon.stats.dps).toBe(100);
    expect(falcon.stats.skillCooldown).toBe(8);
  });

  it('铁砧 DPS 低于猎隼但承伤更高（重装 vs 均衡，PRD §3.2）', () => {
    const vm = buildShipyard(progressedSave());
    const falcon = vm.ships.find((s) => s.id === 'falcon')!;
    const anvil = vm.ships.find((s) => s.id === 'anvil')!;
    expect(anvil.stats.durability).toBeGreaterThan(falcon.stats.durability);
    expect(anvil.stats.dps).toBeLessThan(falcon.stats.dps);
    expect(anvil.stats.speed).toBeLessThan(falcon.stats.speed);
  });

  it('当前选中舰船标记正确', () => {
    const vm = buildShipyard(progressedSave());
    expect(vm.selectedShipId).toBe('anvil');
    expect(vm.ships.find((s) => s.id === 'anvil')!.selected).toBe(true);
    expect(vm.ships.filter((s) => s.selected)).toHaveLength(1);
  });

  it('突破状态：初始阶位加成与下一阶预览（V3.0 E3）', () => {
    const vm = buildShipyard(saveWith());
    const falcon = vm.ships.find((s) => s.id === 'falcon')!;
    expect(falcon.breakthrough.tier).toBe(0);
    expect(falcon.breakthrough.name).toBe('初始');
    expect(falcon.breakthrough.bonus).toEqual({
      armorRatio: 0, shieldRatio: 0, damageRatio: 0, skillCooldownRatio: 0,
    });
    expect(falcon.breakthrough.nextBonus).toEqual({
      armorRatio: 0.08, shieldRatio: 0.08, damageRatio: 0.05, skillCooldownRatio: 0.02,
    });
    expect(falcon.breakthrough.cost).toEqual({ crystal: 12, alloy: 1500 });
  });

  it('突破状态：已升阶后展示当前加成与下一阶消耗', () => {
    const save = progressedSave();
    save.ships.falcon = {
      unlocked: true, equippedSkin: 'default', modules: [], level: 1, breakthrough: 2, weaponMode: 'standard',
    };
    const vm = buildShipyard(save);
    const falcon = vm.ships.find((s) => s.id === 'falcon')!;
    expect(falcon.breakthrough.tier).toBe(2);
    expect(falcon.breakthrough.name).toBe('突破 II');
    expect(falcon.breakthrough.bonus.armorRatio).toBe(0.16);
    expect(falcon.breakthrough.nextBonus?.armorRatio).toBe(0.25);
    expect(falcon.breakthrough.cost).toEqual({ crystal: 60, alloy: 9000 });
  });

  it('突破状态：满阶无下一阶', () => {
    const save = progressedSave();
    save.ships.falcon = {
      unlocked: true, equippedSkin: 'default', modules: [], level: 1, breakthrough: 3, weaponMode: 'standard',
    };
    const vm = buildShipyard(save);
    const falcon = vm.ships.find((s) => s.id === 'falcon')!;
    expect(falcon.breakthrough.tier).toBe(3);
    expect(falcon.breakthrough.name).toBe('突破 III');
    expect(falcon.breakthrough.nextBonus).toBeNull();
    expect(falcon.breakthrough.cost).toBeNull();
  });
});

describe('关卡摘要', () => {
  it('未通关关卡 stars 为 0', () => {
    const summary = buildStageSummary('1-1', saveWith())!;
    expect(summary.cleared).toBe(false);
    expect(summary.stars).toBe(0);
    expect(summary.unlocked).toBe(true);
  });

  it('通关后记录星级与最佳成绩', () => {
    const summary = buildStageSummary('1-3', progressedSave())!;
    expect(summary.cleared).toBe(true);
    expect(summary.stars).toBe(3);
    expect(summary.bestScore).toBe(5000);
    expect(summary.bestTime).toBe(80);
  });

  it('通关 1-5 后解锁 1-6，但 1-7 仍未解锁', () => {
    expect(buildStageSummary('1-6', progressedSave())!.unlocked).toBe(true);
    expect(buildStageSummary('1-7', progressedSave())!.unlocked).toBe(false);
  });

  it('近域首关在太阳系通关后解锁并显示正确星域名', () => {
    const solarSave = nearClearedSave();
    delete solarSave.stages['near-1'];
    expect(buildStageSummary('near-1', solarSave)!.unlocked).toBe(true);
    expect(buildStageSummary('near-2', solarSave)!.unlocked).toBe(false);
    expect(buildStageSummary('near-1', nearClearedSave())!.regionLabel).toBe('近域星区');
  });

  it('目标类型有对应中文标签', () => {
    const summary = buildStageSummary('1-6', progressedSave())!;
    expect(summary.objective.label).toBe(OBJECTIVE_LABELS.escort.label);
    expect(summary.objective.description).toBeTruthy();
  });

  it('Boss 关标记正确', () => {
    expect(buildStageSummary('1-5', progressedSave())!.hasBoss).toBe(true);
    expect(buildStageSummary('1-1', progressedSave())!.hasBoss).toBe(false);
  });

  it('敌人构成去重且非空', () => {
    const summary = buildStageSummary('1-1', progressedSave())!;
    expect(summary.enemyNames.length).toBeGreaterThan(0);
    expect(new Set(summary.enemyNames).size).toBe(summary.enemyNames.length);
  });

  it('星级条件有三条且带文案', () => {
    const summary = buildStageSummary('1-1', progressedSave())!;
    expect(summary.starConditions).toHaveLength(3);
    expect(summary.starConditions[0]!.description).toBe('完成关卡');
  });

  it('不存在的关卡返回 null', () => {
    expect(buildStageSummary('9-9', saveWith())).toBeNull();
  });
});

describe('关卡准备页数据', () => {
  it('包含敌人总数与推荐舰型', () => {
    const vm = buildStageBriefing('1-1', progressedSave());
    expect(vm.totalEnemies).toBeGreaterThan(0);
    expect(vm.recommendedShipIds.length).toBeGreaterThan(0);
  });

  it('推荐舰型均为已解锁的', () => {
    const vm = buildStageBriefing('1-1', progressedSave());
    const unlocked = new Set(['falcon', 'anvil', 'swift']);
    for (const id of vm.recommendedShipIds) {
      expect(unlocked.has(id)).toBe(true);
    }
  });

  it('穿越关推荐机动性舰型', () => {
    const vm = buildStageBriefing('1-3', progressedSave());
    expect(vm.recommendedShipIds).toContain('swift');
  });
});

describe('主菜单数据', () => {
  it('新玩家无已通关关卡，下一个目标是 1-1', () => {
    const vm = buildMainMenu(saveWith());
    expect(vm.clearedStages).toBe(0);
    expect(vm.nextStage?.id).toBe('1-1');
  });

  it('通关 1-5 后下一个目标是 1-6', () => {
    const vm = buildMainMenu(progressedSave());
    expect(vm.clearedStages).toBe(5);
    expect(vm.nextStage?.id).toBe('1-6');
  });

  it('累计得分为各关最高分之和', () => {
    const vm = buildMainMenu(progressedSave());
    expect(vm.totalScore).toBe(5 * 5000);
    expect(vm.totalStars).toBe(15);
  });

  it('显示当前舰船与货币', () => {
    const vm = buildMainMenu(progressedSave());
    expect(vm.currentShip?.id).toBe('anvil');
    expect(vm.currencies.starCoin).toBe(12345);
  });

  it('未解锁舰船数作为红点提示', () => {
    const vm = buildMainMenu(saveWith());
    expect(vm.pendingShipUnlocks).toBe(5);
  });
});

describe('结算页数据', () => {
  const outcome = {
    victory: true,
    elapsed: 72.4,
    kills: 20,
    eliteKills: 2,
    bossKills: 1,
    graze: 45,
    maxCombo: 30,
    damageTaken: 12.3,
  };

  it('胜利时无失败文案，展示奖励', () => {
    const save = progressedSave();
    const vm = buildResult(
      '1-1',
      outcome,
      { stars: 3, conditions: [] },
      {
        killScore: 100,
        grazeScore: 10,
        comboScore: 10,
        timeScore: 10,
        starBonus: 10,
        total: 140,
      },
      save,
      { isFirstClear: true, newBestScore: true, newBestTime: true },
      { starCoin: 800, alloy: 120, crystal: 0, skinShard: 2 },
    );
    expect(vm.victory).toBe(true);
    expect(vm.failMessage).toBeUndefined();
    expect(vm.rewards?.starCoin).toBe(800);
    expect(vm.isFirstClear).toBe(true);
    expect(vm.newRecords.score).toBe(true);
  });

  it('失败时展示失败原因且无奖励', () => {
    const vm = buildResult(
      '1-1',
      { ...outcome, victory: false, failReason: 'player_dead' },
      { stars: 0, conditions: [] },
      {
        killScore: 0, grazeScore: 0, comboScore: 0, timeScore: 0, starBonus: 0, total: 0,
      },
      saveWith(),
      { isFirstClear: false, newBestScore: false, newBestTime: false },
    );
    expect(vm.victory).toBe(false);
    expect(vm.failMessage).toContain('失败');
    expect(vm.rewards).toBeNull();
  });

  it('超时失败有独立文案', () => {
    const vm = buildResult(
      '1-10',
      { ...outcome, victory: false, failReason: 'timeout' },
      { stars: 0, conditions: [] },
      {
        killScore: 0, grazeScore: 0, comboScore: 0, timeScore: 0, starBonus: 0, total: 0,
      },
      saveWith(),
      { isFirstClear: false, newBestScore: false, newBestTime: false },
    );
    expect(vm.failMessage).toContain('撤离');
  });

  it('星级明细含达成状态与实际值', () => {
    const vm = buildResult(
      '1-1',
      outcome,
      {
        stars: 2,
        conditions: [
          { condition: { type: 'clear', value: 0 }, met: true, actual: 1, required: 1 },
          { condition: { type: 'time_under', value: 120 }, met: true, actual: 72, required: 120 },
          { condition: { type: 'graze_over', value: 50 }, met: false, actual: 45, required: 50 },
        ],
      },
      {
        killScore: 0, grazeScore: 0, comboScore: 0, timeScore: 0, starBonus: 0, total: 0,
      },
      saveWith(),
      { isFirstClear: false, newBestScore: false, newBestTime: false },
    );
    expect(vm.stars.value).toBe(2);
    expect(vm.stars.details).toHaveLength(3);
    expect(vm.stars.details[2]!.met).toBe(false);
    expect(vm.stars.details[1]!.actual).toContain('秒');
  });
});

describe('图鉴数据', () => {
  it('列出全部敌舰与 Boss', () => {
    const vm = buildCollection(saveWith());
    expect(vm.enemies).toHaveLength(16); // V7.0：界外 echo / echo_shard / warpless
    expect(vm.bosses).toHaveLength(6); // V7.0：第 6 Boss abyss
    expect(vm.counts.enemies.collected).toBe(0);
  });

  it('图鉴包含近域 Archon Boss', () => {
    const vm = buildCollection(saveWith());
    const archon = vm.bosses.find((b) => b.id === 'archon');
    expect(archon).toBeDefined();
    expect(archon!.name).toContain('Archon');
    expect(archon!.hp).toBe(5500);
  });

  it('收集后标记为已解锁', () => {
    const save = saveWith();
    save.collection.enemies = ['scout', 'interceptor'];
    const vm = buildCollection(save);
    expect(vm.counts.enemies.collected).toBe(2);
    expect(vm.enemies.find((e) => e.id === 'scout')!.collected).toBe(true);
  });
});
