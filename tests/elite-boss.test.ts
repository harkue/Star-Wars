import { describe, expect, it } from 'vitest';
import { loadConfig } from '../src/config/index.ts';
import { BattleWorld } from '../src/core/battle/world.ts';
import type { Enemy } from '../src/core/battle/entities.ts';

/**
 * V3.0 B3 精英小 Boss 测试
 *
 * 精英小 Boss（elite_boss）复用 Boss 的阶段阈值字段（phaseThresholds），
 * 但 bossId 保持 null —— 与真 Boss 区分。掉落/回能介于精英与 Boss 之间。
 */

const config = loadConfig();

function makeWorld(stageId = '1-1'): BattleWorld {
  const stage = config.stages.get(stageId)!;
  const diff = config.difficulty.get(stage.difficultyKey)!;
  return new BattleWorld({
    ship: config.ships.get('falcon')!,
    stage,
    enemyConfigs: config.enemies,
    bossConfigs: config.bosses,
    enemyHpMultiplier: diff.hpMultiplier,
    enemyDamageMultiplier: diff.damageMultiplier,
    enemyBulletSpeedMultiplier: diff.bulletSpeedMultiplier,
    enemyCountMultiplier: diff.countMultiplier,
    timeLimit: null,
    rngSeed: 7,
  });
}

/** 按配置造一只精英小 Boss（模拟 spawnEnemy 的字段映射） */
function spawnMiniBoss(w: BattleWorld, hpScale = 1): Enemy {
  const cfg = config.enemies.get('elite_boss')!;
  const hp = Math.round(cfg.hp * hpScale);
  const e: Enemy = {
    kind: 'enemy',
    alive: true,
    id: 800000,
    typeId: cfg.id,
    x: w.player.x,
    y: w.player.y - 400,
    hp,
    maxHp: hp,
    shield: cfg.shield,
    radius: cfg.radius,
    speed: cfg.speed,
    pathT: 0,
    pathKind: 'hover',
    pathStart: { x: w.player.x, y: w.player.y - 400 },
    pathEnd: { x: w.player.x, y: w.player.y - 400 },
    vx: 0,
    vy: 0,
    fireTimer: 99,
    fireInterval: cfg.fireInterval,
    fireCount: cfg.fireCount,
    firePattern: cfg.firePattern,
    bulletSpeed: cfg.bulletSpeed ?? 0,
    bulletDamage: cfg.bulletDamage,
    contactDamage: cfg.contactDamage,
    behavior: cfg.behavior,
    behaviorTimer: 0,
    behaviorPhase: 0,
    summonsMade: 0,
    stealth: false,
    stealthTimer: 0,
    warnTimer: 0,
    warnDuration: 0,
    score: cfg.score,
    elite: cfg.score >= 500,
    phase: 0,
    phaseThresholds: cfg.phaseThresholds ? [...cfg.phaseThresholds] : [],
    bossId: null,
    invincibleTimer: 0,
    summonTimer: 0,
    gateSegment: -1,
    lifetime: 0,
    maxLifetime: 300,
  };
  w.enemies.add(e);
  return e;
}

/** 用一发玩家子弹命中（伤害可控） */
function hitWith(w: BattleWorld, e: Enemy, damage: number): void {
  e.hp = Math.max(1, e.hp);
  w.playerBullets.add({
    kind: 'playerBullet',
    alive: true,
    x: e.x,
    y: e.y,
    vx: 0,
    vy: 0,
    radius: 10,
    damage,
    pierce: 1,
    hitIds: new Set(),
    splashRadius: 0,
    splashFactor: 0,
    homingTarget: 0,
    homingTurn: 0,
    life: 1,
  });
  // 多帧推进：越过阶段切换的顿帧（0.06s），保证子弹结算
  for (let i = 0; i < 10; i++) {
    w.update(1 / 60, { moveX: 0, moveY: 0, skillPressed: false });
  }
}

describe('精英小 Boss 配置（config/enemies.json）', () => {
  it('elite_boss 条目存在且带阶段阈值', () => {
    const cfg = config.enemies.get('elite_boss')!;
    expect(cfg.name).toBe('精英中枢 Elite Nexus');
    expect(cfg.phaseThresholds).toEqual([0.7, 0.4]);
    expect(cfg.behavior).toBe('elite_boss_sway');
    expect(cfg.firePattern).toBe('ring');
  });

  it('四个关卡的精英波引用 elite_boss（1-6 / 1-7 / galaxy-2 / void-2）', () => {
    for (const id of ['1-6', '1-7', 'galaxy-2', 'void-2']) {
      const stage = config.stages.get(id)!;
      const usesMiniBoss = stage.waves.some(
        (w) =>
          w.kind === 'elite' &&
          w.entries.some((en) => en.enemyType === 'elite_boss'),
      );
      expect(usesMiniBoss, `${id} 应包含精英小 Boss 波`).toBe(true);
    }
  });
});

describe('精英小 Boss 战斗行为', () => {
  it('miniBoss getter 返回小 Boss，真 Boss 不算', () => {
    const w = makeWorld();
    const mini = spawnMiniBoss(w);
    expect(w.miniBoss).not.toBeNull();
    expect(w.miniBoss?.id).toBe(mini.id);
    // 真 Boss 不应出现在 miniBoss
    expect(w.boss).toBeNull();
  });

  it('elite_boss_sway：悬停锚定高度，横向摆动不出界', () => {
    const w = makeWorld();
    const e = spawnMiniBoss(w);
    const anchorY = 1920 * 0.32; // SCREEN.height * 0.32
    for (let i = 0; i < 60 * 5; i++) {
      w.update(1 / 60, { moveX: 0, moveY: 0, skillPressed: false });
    }
    expect(e.alive).toBe(true);
    expect(Math.abs(e.y - anchorY)).toBeLessThan(30);
    expect(e.x).toBeGreaterThanOrEqual(0);
    expect(e.x).toBeLessThanOrEqual(1080);
  });

  it('阶段切换：HP 跌破 70% 触发 phase 1 + 顿帧无敌', () => {
    const w = makeWorld();
    const e = spawnMiniBoss(w);
    w.player.energy = 0; // 排除满能量封顶干扰
    // 一发伤害破盾并把 HP 打到 70% 以下（不击杀）：护盾 400 + 36% HP
    hitWith(w, e, e.shield + e.maxHp * 0.36);
    expect(e.phase).toBe(1);
    expect(e.invincibleTimer).toBeGreaterThan(0);
    expect(w.events.some((ev) => ev.type === 'phaseChanged')).toBe(true);
    // 击杀分档回能 +30（介于精英 15 与 Boss 60 之间）
    hitWith(w, e, e.hp + e.shield);
    expect(w.player.energy).toBeGreaterThanOrEqual(30);
    const killed = w.events.find(
      (ev) => ev.type === 'enemyKilled' && ev.kind === 'elite_boss',
    );
    expect(killed).toBeDefined();
  });

  it('掉落介于精英与 Boss 之间：晶体 1、星币 800–1500', () => {
    const w = makeWorld();
    const e = spawnMiniBoss(w);
    hitWith(w, e, e.maxHp + e.shield);
    const types: string[] = [];
    let coin = 0;
    w.pickups.forEach((p) => {
      types.push(p.item);
      if (p.item === 'star_coin') coin = p.amount;
    });
    expect(types).toContain('crystal');
    expect(types).toContain('material');
    expect(types).toContain('shield_module');
    expect(coin).toBeGreaterThanOrEqual(800);
    expect(coin).toBeLessThanOrEqual(1500);
    // 真 Boss 专属掉落不应出现
    expect(types).not.toContain('blueprint');
  });

  it('击杀计入 eliteKills 而非 bossKills', () => {
    const w = makeWorld();
    const e = spawnMiniBoss(w);
    hitWith(w, e, e.maxHp + e.shield);
    expect(w.player.stats.eliteKills).toBe(1);
    expect(w.player.stats.bossKills).toBe(0);
  });
});
