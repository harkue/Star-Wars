import { describe, expect, it } from 'vitest';
import { loadConfig } from '../src/config/index.ts';
import { StageRunner } from '../src/core/stage/runner.ts';
import {
  calculateLiveScore,
  calculateStageScore,
  calculateTotalScore,
  evaluateStars,
} from '../src/core/score/index.ts';
import {
  MemoryStorage,
  SaveManager,
  createDefaultSave,
  migrate,
  SAVE_SCHEMA_VERSION,
} from '../src/core/save/index.ts';
import type { BattleInput } from '../src/core/battle/world.ts';

const config = loadConfig();
const IDLE: BattleInput = { moveX: 0, moveY: 0, skillPressed: false };

describe('关卡状态机', () => {
  it('初始为过场阶段', () => {
    const runner = new StageRunner('1-1', 'falcon');
    expect(runner.currentPhase).toBe('briefing');
    expect(runner.battleWorld).toBeNull();
  });

  it('过场结束后进入战斗阶段', () => {
    const runner = new StageRunner('1-1', 'falcon');
    runner.skipBriefing();
    expect(runner.currentPhase).toBe('combat');
    expect(runner.battleWorld).not.toBeNull();
  });

  it('波次进度初始指向第一波', () => {
    const runner = new StageRunner('1-1', 'falcon');
    runner.skipBriefing();
    const total = config.stages.get('1-1')!.waves.length;
    expect(runner.battleWorld!.waveProgress).toEqual({
      current: 1,
      total,
      remaining: total,
    });
  });

  it('可跳过过场', () => {
    const runner = new StageRunner('1-1', 'falcon');
    expect(runner.briefingRemaining).toBeGreaterThan(0);
    runner.skipBriefing();
    expect(runner.briefingRemaining).toBe(0);
  });

  it('不存在的关卡抛错', () => {
    expect(() => new StageRunner('9-9', 'falcon')).toThrow();
  });

  it('战斗结束后产生结算结果', () => {
    const runner = new StageRunner('1-1', 'falcon');
    runner.skipBriefing();
    // 强制结束
    const world = runner.battleWorld!;
    world.player.hp = 0;
    world.player.alive = false;
    world.update(1 / 60, IDLE);
    runner.update(1 / 60, IDLE);
    expect(runner.currentPhase).toBe('failed');
    expect(runner.stageResult).not.toBeNull();
    expect(runner.stageResult!.victory).toBe(false);
  });
});

describe('得分计算（PRD §6.4）', () => {
  const outcome = {
    victory: true,
    elapsed: 60,
    kills: 20,
    eliteKills: 2,
    bossKills: 1,
    graze: 50,
    maxCombo: 30,
    damageTaken: 10,
  };

  it('击杀分区分普通/精英/Boss', () => {
    const s = calculateStageScore(outcome, 0);
    // (20-2-1)*100 + 2*500 + 1*5000 = 1700 + 1000 + 5000 = 7700
    expect(s.killScore).toBe(7700);
  });

  it('擦弹分每擦弹 10 分', () => {
    expect(calculateStageScore(outcome, 0).grazeScore).toBe(500);
  });

  it('连击分每 10 段 +50', () => {
    expect(calculateStageScore(outcome, 0).comboScore).toBe(150);
  });

  it('时间分每秒 +5', () => {
    expect(calculateStageScore(outcome, 0).timeScore).toBe(300);
  });

  it('星级奖励每星 +1000', () => {
    expect(calculateStageScore(outcome, 3).starBonus).toBe(3000);
  });

  it('总分等于各项之和', () => {
    const s = calculateStageScore(outcome, 2);
    expect(s.total).toBe(
      s.killScore + s.grazeScore + s.comboScore + s.timeScore + s.starBonus,
    );
  });

  it('实时得分与结算口径一致且不含星级奖励', () => {
    const live = calculateLiveScore(
      {
        kills: outcome.kills,
        eliteKills: outcome.eliteKills,
        bossKills: outcome.bossKills,
        graze: outcome.graze,
        maxCombo: outcome.maxCombo,
      },
      outcome.elapsed,
    );
    expect(live).toBe(calculateStageScore(outcome, 0).total);
  });

  it('累计总分取各关最高分之和', () => {
    expect(calculateTotalScore({ '1-1': 1000, '1-2': 2000 })).toBe(3000);
    expect(calculateTotalScore({})).toBe(0);
  });
});

describe('星级评定（PRD §6.4）', () => {
  const stage = config.stages.get('1-1')!;

  it('失败时 0 星（未完成关卡不应得星）', () => {
    const r = evaluateStars(stage, {
      victory: false,
      score: 0,
      elapsed: 10,
      damageTaken: 999,
      maxHp: 140,
      graze: 999,
    });
    expect(r.stars).toBe(0);
  });

  it('通关至少 1 星', () => {
    const r = evaluateStars(stage, {
      victory: true,
      score: 0,
      elapsed: 500,
      damageTaken: 999,
      maxHp: 140,
      graze: 0,
    });
    expect(r.stars).toBeGreaterThanOrEqual(1);
  });

  it('时间与低损达标时获得三星', () => {
    const r = evaluateStars(stage, {
      victory: true,
      score: 0,
      elapsed: 60,
      damageTaken: 10,
      maxHp: 140,
      graze: 50,
    });
    expect(r.stars).toBe(3);
  });

  it('擦弹不足时三星不达标', () => {
    const r = evaluateStars(stage, {
      victory: true,
      score: 0,
      elapsed: 60,
      damageTaken: 10,
      maxHp: 140,
      graze: 0,
    });
    expect(r.stars).toBeLessThan(3);
  });

  it('护送关按目标剩余血量评星', () => {
    const escort = config.stages.get('1-6')!;
    const high = evaluateStars(escort, {
      victory: true,
      score: 0,
      elapsed: 90,
      damageTaken: 10,
      maxHp: 260,
      graze: 0,
      targetHpRatio: 0.95,
    });
    expect(high.stars).toBe(3);

    const low = evaluateStars(escort, {
      victory: true,
      score: 0,
      elapsed: 90,
      damageTaken: 10,
      maxHp: 260,
      graze: 0,
      targetHpRatio: 0.3,
    });
    expect(low.stars).toBeLessThan(3);
  });

  it('撤离关按剩余时间评星', () => {
    const extract = config.stages.get('1-10')!;
    const r = evaluateStars(extract, {
      victory: true,
      score: 0,
      elapsed: 40,
      damageTaken: 0,
      maxHp: 140,
      graze: 50,
      timeRemaining: 50,
    });
    expect(r.stars).toBe(3);
  });
});

describe('存档系统（PRD §14 / §16.3）', () => {
  it('无存档时返回默认存档', () => {
    const storage = new MemoryStorage();
    const save = new SaveManager(storage);
    expect(save.snapshot.schema_version).toBe(SAVE_SCHEMA_VERSION);
    expect(save.snapshot.selectedShip).toBe('falcon');
  });

  it('写入后可读回', () => {
    const storage = new MemoryStorage();
    const save = new SaveManager(storage);
    save.addCurrency({ starCoin: 1000 });
    const reloaded = new SaveManager(storage);
    expect(reloaded.snapshot.currencies.starCoin).toBe(1000);
  });

  it('记录通关只保留历史最优（防刷分，PRD §11.4）', () => {
    const save = new SaveManager(new MemoryStorage());
    const first = save.recordClear('1-1', { stars: 2, score: 5000, time: 90 });
    expect(first.isFirstClear).toBe(true);
    expect(first.newBestScore).toBe(true);

    const worse = save.recordClear('1-1', { stars: 1, score: 1000, time: 120 });
    expect(worse.isFirstClear).toBe(false);
    expect(worse.newBestScore).toBe(false);
    expect(save.getStage('1-1').stars).toBe(2);
    expect(save.getStage('1-1').bestScore).toBe(5000);

    const better = save.recordClear('1-1', { stars: 3, score: 9000, time: 70 });
    expect(better.newBestScore).toBe(true);
    expect(better.newBestTime).toBe(true);
    expect(save.getStage('1-1').bestScore).toBe(9000);
    expect(save.getStage('1-1').bestTime).toBe(70);
  });

  it('存档损坏时回退默认存档', () => {
    const storage = new MemoryStorage();
    storage.write('starwars.save.v1', '{ 这不是合法 JSON');
    const save = new SaveManager(storage);
    expect(save.snapshot.schema_version).toBe(SAVE_SCHEMA_VERSION);
  });

  it('迁移函数补全缺失字段', () => {
    const legacy = { ...createDefaultSave(), schema_version: 0 };
    delete (legacy as Partial<typeof legacy>).settings;
    const migrated = migrate(legacy);
    expect(migrated.schema_version).toBe(SAVE_SCHEMA_VERSION);
    expect(migrated.settings).toBeDefined();
    expect(migrated.settings.maxFps).toBe(60);
  });

  it('兑换历史最多保留 50 条', () => {
    const save = new SaveManager(new MemoryStorage());
    for (let i = 0; i < 60; i++) {
      save.addRedeemHistory(`CODE${i}`, '星币×1000');
    }
    expect(save.snapshot.redeemHistory.length).toBe(50);
    expect(save.snapshot.redeemHistory[0]!.code).toBe('CODE59');
  });

  it('图鉴收集不重复记录', () => {
    const save = new SaveManager(new MemoryStorage());
    save.collect('enemies', 'scout');
    save.collect('enemies', 'scout');
    expect(save.snapshot.collection.enemies).toEqual(['scout']);
  });
});
