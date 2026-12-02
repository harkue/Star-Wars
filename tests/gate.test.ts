import { describe, expect, it } from 'vitest';
import { loadConfig } from '../src/config/index.ts';
import { BattleWorld } from '../src/core/battle/world.ts';
import type { BattleInput } from '../src/core/battle/world.ts';

/**
 * 纵向推进类关卡（穿越 / 撤离）的分段闸门机制
 *
 * ## 为什么需要这个机制
 *
 * 纵向推进类关卡的物理距离只有约 1270 px，玩家以 420 px/s 直冲只要 3 秒 ——
 * 远远达不到 PRD §5.8 要求的 60–120 秒。
 *
 * 解决方式是「分段推进 + 闸门」：
 * - 玩家向上推进到当前段终点
 * - 段终点附近有存活守卫时闸门关闭，玩家被顶住，必须清掉守卫
 * - 清空后闸门开启，进入下一段
 *
 * 这套机制同时提供了「被包围 → 撕开缺口 → 冲出」的玩法体验（PRD §5.4.4）。
 */

const config = loadConfig();
const IDLE: BattleInput = { moveX: 0, moveY: 0, skillPressed: false };

function makeWorld(stageId: string, opts: { noTimeLimit?: boolean } = {}): BattleWorld {
  const stage = config.stages.get(stageId)!;
  const diff = config.difficulty.get(stage.difficultyKey)!;
  const params = stage.objective.params;
  return new BattleWorld({
    ship: config.ships.get('falcon')!,
    stage,
    enemyConfigs: config.enemies,
    bossConfigs: config.bosses,
    enemyHpMultiplier: diff.hpMultiplier,
    enemyDamageMultiplier: diff.damageMultiplier,
    enemyBulletSpeedMultiplier: diff.bulletSpeedMultiplier,
    enemyCountMultiplier: diff.countMultiplier,
    timeLimit: opts.noTimeLimit ? null : stage.timeLimit,
    windPush: Number(params.windPushSpeed ?? 0),
    rngSeed: 42,
  });
}

/** 一直向上冲 */
const RUSH_UP: BattleInput = { moveX: 0, moveY: -1, skillPressed: false };

describe('纵向推进关卡配置', () => {
  it('穿越关与撤离关都配置了分段数', () => {
    for (const id of ['1-3', '1-10']) {
      const stage = config.stages.get(id)!;
      const segments = Number(stage.objective.params.segments ?? 0);
      expect(segments, `${id} 应配置分段数`).toBeGreaterThan(1);
    }
  });

  it('推进类关卡配置了闸门守卫（ambushRadius）', () => {
    for (const id of ['1-3', '1-10']) {
      const stage = config.stages.get(id)!;
      const radius = Number(stage.objective.params.ambushRadius ?? 0);
      expect(radius, `${id} 应配置 ambushRadius`).toBeGreaterThan(0);
    }
  });
});

describe('闸门机制', () => {
  it('直冲无法一次通关（闸门会挡住玩家）', () => {
    const w = makeWorld('1-10', { noTimeLimit: true });
    const dt = 1 / 60;
    for (let f = 0; f < 60 * 30; f++) {
      w.update(dt, RUSH_UP);
      if (w.finished) break;
    }
    // 30 秒内不应通关（闸门需要清理守卫）
    expect(w.outcome?.victory, '闸门未生效：直冲直接通关了').toBeFalsy();
    // 但玩家确实被推进了（进度 > 0）
    expect(w.traverseProgress).toBeGreaterThan(0);
  });

  it('闸门关闭时玩家被顶在段终点，不会穿过', () => {
    const w = makeWorld('1-10', { noTimeLimit: true });
    const dt = 1 / 60;
    let minY = Infinity;
    for (let f = 0; f < 60 * 10; f++) {
      w.update(dt, RUSH_UP);
      minY = Math.min(minY, w.player.y);
      if (w.finished) break;
    }
    // 玩家不会一路冲到顶部（y ≈ 260），闸门会拦住
    expect(minY).toBeGreaterThan(400);
  });

  it('清掉守卫后可以继续推进', () => {
    const w = makeWorld('1-10', { noTimeLimit: true });
    const dt = 1 / 60;
    // 模拟一个能清场的玩家：持续射击并推进
    for (let f = 0; f < 60 * 120; f++) {
      // 直接消灭所有敌人（模拟完美操作）
      w.enemies.forEach((e) => {
        e.alive = false;
      });
      w.update(dt, RUSH_UP);
      if (w.finished) break;
    }
    expect(w.outcome?.victory, '清空守卫后应能通关').toBe(true);
    expect(w.traverseProgress).toBe(1);
  });
});

describe('撤离关超时退出（用户报告的问题）', () => {
  it('倒计时归零判定失败', () => {
    const w = makeWorld('1-10');
    w.timeRemaining = 1;
    const dt = 1 / 60;
    for (let f = 0; f < 120; f++) {
      w.update(dt, IDLE);
      if (w.finished) break;
    }
    expect(w.finished).toBe(true);
    expect(w.outcome?.victory).toBe(false);
    expect(w.outcome?.failReason).toBe('timeout');
  });

  it('超时后战斗立即结束，不残留运行状态', () => {
    const w = makeWorld('1-10');
    w.timeRemaining = 0.5;
    const dt = 1 / 60;
    for (let f = 0; f < 60; f++) {
      w.update(dt, IDLE);
      if (w.finished) break;
    }
    expect(w.finished).toBe(true);
    expect(w.timeRemaining).toBe(0);
  });

  it('撤离关配置了倒计时且为正数', () => {
    const stage = config.stages.get('1-10')!;
    expect(stage.timeLimit).toBeGreaterThan(0);
  });
});

describe('推进类关卡的时长合理性', () => {
  it('直冲不会 3 秒就通关（避免刷关）', () => {
    const w = makeWorld('1-10', { noTimeLimit: true });
    const dt = 1 / 60;
    for (let f = 0; f < 60 * 10; f++) {
      w.update(dt, RUSH_UP);
      if (w.finished) break;
    }
    // 10 秒内不该通关
    expect(w.outcome?.victory ?? false).toBe(false);
  });
});
