import { describe, expect, it } from 'vitest';
import { StageRunner } from '../src/core/stage/runner.ts';
import type { BattleInput } from '../src/core/battle/world.ts';
import { loadConfig } from '../src/config/index.ts';

const IDLE: BattleInput = { moveX: 0, moveY: 0, skillPressed: false };

/** 敌人最小结构（测试只操作这几个字段） */
interface EnemyLike {
  alive: boolean;
  x: number;
  y: number;
  behaviorTimer: number;
}

/** 取首个存活敌人（ActiveList 无 find） */
function firstAliveEnemy(
  world: { enemies: { forEach: (cb: (e: EnemyLike) => void) => void } },
): EnemyLike | null {
  let found: EnemyLike | null = null;
  world.enemies.forEach((e) => {
    if (!found && e.alive) found = e;
  });
  return found;
}

/**
 * 推进战斗：每帧清空敌人与敌弹（玩家不接伤害），
 * 直到世界结束（护送抵达/据点存活通关）或超过模拟上限。
 * 波次推进由世界自身按生成表完成。
 */
function runUntilFinished(runner: StageRunner, maxSeconds = 120): boolean {
  runner.skipBriefing();
  const world = runner.battleWorld!;
  const frames = Math.ceil(maxSeconds * 60);
  for (let i = 0; i < frames; i++) {
    if (world.finished) return true;
    world.enemies.forEach((e) => {
      e.alive = false;
    });
    world.enemyBullets.clear();
    runner.update(1 / 60, IDLE);
  }
  return world.finished;
}

/**
 * 目标被毁路径：目标血量压到 1，把场上敌人瞬移到目标身旁
 *（敌人行为计时到点按概率攻击目标），推进到世界结束。
 */
function runUntilTargetDead(runner: StageRunner, maxFrames = 600): void {
  runner.skipBriefing();
  const world = runner.battleWorld!;
  const t = world.targetUnit!;
  t.hp = 1;
  t.shield = 0;
  // 玩家无敌，避免其他敌人干扰出失败原因
  world.player.invincibleTimer = 9999;
  for (let i = 0; i < maxFrames; i++) {
    if (world.finished) return;
    const attacker = firstAliveEnemy(world);
    if (attacker) {
      attacker.x = t.x;
      attacker.y = t.y;
      attacker.behaviorTimer = 999;
    }
    runner.update(1 / 60, IDLE);
  }
}

describe('护送目标 · 端到端（V4.0 F5）', () => {
  it('护航运输舰抵达终点 → 通关', () => {
    const runner = new StageRunner('1-6', 'falcon');
    const finished = runUntilFinished(runner);
    expect(finished).toBe(true);
    expect(runner.stageResult!.victory).toBe(true);
    expect(runner.stageResult!.stageId).toBe('1-6');
  });

  it('运输舰被毁 → 失败（目标损毁）', () => {
    const runner = new StageRunner('1-6', 'falcon');
    runUntilTargetDead(runner);
    const world = runner.battleWorld!;
    expect(world.finished).toBe(true);
    expect(world.outcome?.victory).toBe(false);
    expect(world.outcome?.failReason).toBe('target_dead');
  });
});

describe('据点防守 · 端到端（V4.0 F5）', () => {
  it('撑过全部波次且据点存活 → 通关', () => {
    const runner = new StageRunner('1-9', 'falcon');
    const finished = runUntilFinished(runner);
    const world = runner.battleWorld!;
    expect(world.targetUnit?.alive ?? false).toBe(true);
    expect(finished).toBe(true);
    expect(runner.stageResult!.victory).toBe(true);
    expect(runner.stageResult!.stageId).toBe('1-9');
  });

  it('据点被毁 → 失败（目标损毁）', () => {
    const runner = new StageRunner('1-9', 'falcon');
    runUntilTargetDead(runner);
    const world = runner.battleWorld!;
    expect(world.finished).toBe(true);
    expect(world.outcome?.failReason).toBe('target_dead');
  });

  it('据点关配置：outpostHp/outpostShield 生效', () => {
    const stage = loadConfig().stages.get('1-9')!;
    expect(stage.objective.type).toBe('hold');
    const params = stage.objective.params as Record<string, number>;
    expect(params.outpostHp).toBeGreaterThan(0);
    expect(params.outpostShield).toBeGreaterThan(0);
  });

  it('护送关配置：escortHp/escortSpeed 生效', () => {
    const stage = loadConfig().stages.get('1-6')!;
    expect(stage.objective.type).toBe('escort');
    const params = stage.objective.params as Record<string, number>;
    expect(params.escortHp).toBeGreaterThan(0);
    expect(params.escortSpeed).toBeGreaterThan(0);
  });
});
