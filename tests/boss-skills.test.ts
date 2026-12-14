import { describe, expect, it } from 'vitest';
import { loadConfig } from '../src/config/index.ts';
import { BattleWorld } from '../src/core/battle/world.ts';
import type { Enemy } from '../src/core/battle/entities.ts';

/**
 * V3.0 C4 Boss 专属技能测试
 * 阶段 2 起每 14s 释放一次全屏压迫技；阶段 1 不释放；
 * 释放后进入冷却，冷却结束可再次释放；事件 bossSkill 发出。
 */

const config = loadConfig();

/** 造一个指定 Boss 的世界并直接放入 Boss 实体 */
function bossWorld(bossId: string, phase = 0): BattleWorld {
  const stage = config.stages.get('1-5')!; // seraph 关
  const diff = config.difficulty.get(stage.difficultyKey)!;
  const w = new BattleWorld({
    ship: config.ships.get('falcon')!,
    stage,
    enemyConfigs: config.enemies,
    bossConfigs: config.bosses,
    enemyHpMultiplier: diff.hpMultiplier,
    enemyDamageMultiplier: diff.damageMultiplier,
    enemyBulletSpeedMultiplier: diff.bulletSpeedMultiplier,
    enemyCountMultiplier: diff.countMultiplier,
    timeLimit: null,
    rngSeed: 11,
  });
  const boss = config.bosses.get(bossId)!;
  const hp = boss.hp;
  const e: Enemy = {
    kind: 'enemy',
    alive: true,
    id: 777001,
    typeId: boss.id,
    x: w.player.x,
    y: w.player.y - 700,
    hp,
    maxHp: hp,
    shield: 0,
    radius: 60,
    speed: 60,
    pathT: 0,
    pathKind: 'hover',
    pathStart: { x: w.player.x, y: w.player.y - 700 },
    pathEnd: { x: w.player.x, y: w.player.y - 700 },
    vx: 0,
    vy: 0,
    fireTimer: 99,
    fireInterval: 2,
    fireCount: 0,
    firePattern: 'none',
    bulletSpeed: 0,
    bulletDamage: 0,
    contactDamage: 0,
    behavior: 'boss',
    behaviorTimer: 0,
    behaviorPhase: 0,
    summonsMade: 0,
    stealth: false,
    stealthTimer: 0,
    warnTimer: 0,
    warnDuration: 0,
    score: 5000,
    elite: true,
    phase,
    phaseThresholds: [...boss.phaseThresholds],
    bossId: boss.id,
    invincibleTimer: 0,
    summonTimer: 0,
    gateSegment: -1,
    lifetime: 0,
    maxLifetime: 300,
  };
  w.enemies.add(e);
  return w;
}

describe('Boss 专属技能（V3.0 C4）', () => {
  it('阶段 1 不释放技能', () => {
    const w = bossWorld('seraph', 0);
    const bulletsBefore = w.enemyBullets.countAlive();
    for (let i = 0; i < 60 * 16; i++) {
      w.update(1 / 60, { moveX: 0, moveY: 0, skillPressed: false });
    }
    // 阶段 1 的基础弹幕仍会发射，但不应有 bossSkill 事件
    const skillEvents = w.drainEvents().filter((ev) => ev.type === 'bossSkill');
    expect(skillEvents).toHaveLength(0);
    expect(bulletsBefore).toBe(0);
  });

  it('阶段 2 起释放技能并发出 bossSkill 事件', () => {
    const w = bossWorld('seraph', 2);
    const bulletsBefore = w.enemyBullets.countAlive();
    const swarmBefore = w.enemies.countAlive();
    // 推进一帧触发技能（冷却初始为 0）
    w.update(1 / 60, { moveX: 0, moveY: 0, skillPressed: false });
    const events = w.drainEvents();
    expect(events.some((ev) => ev.type === 'bossSkill')).toBe(true);
    // 虫群风暴：召唤 4 只蜂群机
    expect(w.enemies.countAlive()).toBe(swarmBefore + 4);
    // 技能弹幕已发射
    expect(w.enemyBullets.countAlive()).toBeGreaterThan(bulletsBefore);
  });

  it('技能释放后进入冷却，冷却内不重复释放', () => {
    const w = bossWorld('magmion', 2);
    w.update(1 / 60, { moveX: 0, moveY: 0, skillPressed: false });
    w.drainEvents(); // 清空首帧事件
    // 冷却 14s 内推进 13s，不应再触发技能
    for (let i = 0; i < 60 * 13; i++) {
      w.update(1 / 60, { moveX: 0, moveY: 0, skillPressed: false });
    }
    const skillEvents = w.drainEvents().filter((ev) => ev.type === 'bossSkill');
    expect(skillEvents).toHaveLength(0);
    // 冷却结束（累计 > 14s）后再次释放
    for (let i = 0; i < 60 * 2; i++) {
      w.update(1 / 60, { moveX: 0, moveY: 0, skillPressed: false });
    }
    expect(w.drainEvents().some((ev) => ev.type === 'bossSkill')).toBe(true);
  });

  it('六个 Boss 的技能都会发射弹幕（abyss 虚空坍缩）', () => {
    for (const bossId of ['seraph', 'magmion', 'archon', 'nyx', 'omega', 'abyss']) {
      const w = bossWorld(bossId, 2);
      const before = w.enemyBullets.countAlive();
      w.update(1 / 60, { moveX: 0, moveY: 0, skillPressed: false });
      expect(w.enemyBullets.countAlive()).toBeGreaterThan(before);
    }
  });
});
