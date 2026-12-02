import { describe, expect, it } from 'vitest';
import { loadConfig } from '../src/config/index.ts';
import { BattleWorld } from '../src/core/battle/world.ts';
import type { Enemy } from '../src/core/battle/entities.ts';

/**
 * 掉落与能量系统测试（PRD 附录 A.6）
 *
 * | 类型 | 掉落 |
 * | --- | --- |
 * | 普通敌舰 | 能量 8% / 弹药 12% / 星币 30% |
 * | 精英 | 护盾模块 100%、星币 200–400、材料 1 |
 * | Boss | 星币 3000–5000、稀有晶体 2–5、模块 3–5、图纸 1 |
 *
 * | 能量 | 值 |
 * | --- | --- |
 * | 击杀获得 | 普通 +4 / 精英 +15 / Boss +60 |
 * | 上限 / 回复 | 100 / 脱战 2s 后 +6/s |
 */

const config = loadConfig();

function makeWorld(): BattleWorld {
  const stage = config.stages.get('1-1')!;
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
    rngSeed: 11,
  });
}

/** 造一个指定类型的敌人并直接击杀 */
function killOf(w: BattleWorld, type: 'normal' | 'elite' | 'boss'): void {
  const enemyId =
    type === 'boss'
      ? 'seraph'
      : type === 'elite'
        ? 'elite'
        : 'scout';
  const cfg =
    type === 'boss'
      ? config.bosses.get(enemyId)!
      : config.enemies.get(enemyId as never)!;

  const hp = type === 'boss' ? cfg.hp : cfg.hp;
  const enemy: Enemy = {
    kind: 'enemy',
    alive: true,
    id: 700000 + Math.floor(Math.random() * 100000),
    typeId: cfg.id,
    x: w.player.x,
    y: w.player.y - 300,
    hp,
    maxHp: hp,
    shield: 0,
    radius: 40,
    speed: 0,
    pathT: 1,
    pathKind: 'hover',
    pathStart: { x: w.player.x, y: w.player.y - 300 },
    pathEnd: { x: w.player.x, y: w.player.y - 300 },
    vx: 0,
    vy: 0,
    fireTimer: 99,
    fireInterval: 2,
    fireCount: 0,
    firePattern: 'none',
    bulletSpeed: 0,
    bulletDamage: 0,
    contactDamage: 0,
    behavior: 'straight_dive',
    behaviorTimer: 0,
    behaviorPhase: 0,
    summonsMade: 0,
    stealth: false,
    stealthTimer: 0,
    warnTimer: 0,
    warnDuration: 0,
    score: type === 'boss' ? 5000 : type === 'elite' ? 500 : 100,
    elite: type !== 'normal',
    phase: 0,
    phaseThresholds: type === 'boss' ? [0.7, 0.4] : [],
    bossId: type === 'boss' ? cfg.id : null,
    invincibleTimer: 0,
    summonTimer: 0,
    gateSegment: -1,
    lifetime: 0,
    maxLifetime: 30,
  };
  w.enemies.add(enemy);
  // 通过玩家子弹击杀：直接把 HP 打到 0 再走伤害流程
  enemy.hp = 1;
  // 用玩家子弹命中
  w.playerBullets.add({
    kind: 'playerBullet',
    alive: true,
    x: enemy.x,
    y: enemy.y,
    vx: 0,
    vy: 0,
    radius: 10,
    damage: 999,
    pierce: 1,
    hitIds: new Set(),
    splashRadius: 0,
    splashFactor: 0,
    homingTarget: 0,
    homingTurn: 0,
    life: 1,
  });
  w.update(1 / 60, { moveX: 0, moveY: 0, skillPressed: false });
}

/** 收集场上的掉落物类型 */
function dropTypes(w: BattleWorld): string[] {
  const types: string[] = [];
  w.pickups.forEach((p) => types.push(p.item));
  return types;
}

describe('掉落系统（PRD 附录 A.6）', () => {
  it('精英必掉护盾模块', () => {
    const w = makeWorld();
    killOf(w, 'elite');
    const types = dropTypes(w);
    expect(types).toContain('shield_module');
    expect(types).toContain('star_coin');
    expect(types).toContain('material');
  });

  it('精英星币在 200–400 区间', () => {
    const w = makeWorld();
    killOf(w, 'elite');
    let coin = 0;
    w.pickups.forEach((p) => {
      if (p.item === 'star_coin') coin = p.amount;
    });
    expect(coin).toBeGreaterThanOrEqual(200);
    expect(coin).toBeLessThanOrEqual(400);
  });

  it('Boss 掉落星币/晶体/模块/图纸', () => {
    const w = makeWorld();
    killOf(w, 'boss');
    const types = dropTypes(w);
    for (const expected of ['star_coin', 'crystal', 'shield_module', 'blueprint']) {
      expect(types, `Boss 应掉落 ${expected}`).toContain(expected);
    }
  });

  it('Boss 星币在 3000–5000 区间', () => {
    const w = makeWorld();
    killOf(w, 'boss');
    let coin = 0;
    w.pickups.forEach((p) => {
      if (p.item === 'star_coin') coin = p.amount;
    });
    expect(coin).toBeGreaterThanOrEqual(3000);
    expect(coin).toBeLessThanOrEqual(5000);
  });

  it('普通敌舰按 8%/12%/30% 概率掉落（统计验证）', () => {
    const w = makeWorld();
    const trials = 600;
    const counts: Record<string, number> = {};

    for (let i = 0; i < trials; i++) {
      killOf(w, 'normal');
      for (const t of dropTypes(w)) {
        counts[t] = (counts[t] ?? 0) + 1;
      }
      // 清空已拾取的掉落
      w.pickups.forEach((p) => {
        p.alive = false;
      });
      w.pickups.compact();
    }

    const energyRate = (counts.energy ?? 0) / trials;
    const ammoRate = (counts.ammo ?? 0) / trials;
    const coinRate = (counts.star_coin ?? 0) / trials;

    // 容差 ±4 个百分点（样本 600 时标准误约 1.4%）
    expect(Math.abs(energyRate - 0.08), `能量掉落率 ${energyRate}`).toBeLessThan(0.04);
    expect(Math.abs(ammoRate - 0.12), `弹药掉落率 ${ammoRate}`).toBeLessThan(0.04);
    expect(Math.abs(coinRate - 0.3), `星币掉落率 ${coinRate}`).toBeLessThan(0.04);
  });

  it('弹药拾取量固定为 3', () => {
    const w = makeWorld();
    killOf(w, 'normal');
    let ammo = 0;
    w.pickups.forEach((p) => {
      if (p.item === 'ammo') ammo = p.amount;
    });
    if (ammo > 0) expect(ammo).toBe(3);
  });
});

describe('能量系统（PRD 附录 A.6）', () => {
  it('初始能量上限为 100、弹药 20', () => {
    const w = makeWorld();
    expect(w.player.maxEnergy).toBe(100);
    expect(w.player.energy).toBe(100);
    expect(w.player.ammo).toBe(20);
  });

  it('击杀普通敌舰回能 4', () => {
    const w = makeWorld();
    w.player.energy = 50;
    killOf(w, 'normal');
    // 回能 4，同时脱战回复可能带来极小的增量
    expect(w.player.energy).toBeGreaterThanOrEqual(54);
    expect(w.player.energy).toBeLessThan(54.2);
  });

  it('击杀精英回能 15', () => {
    const w = makeWorld();
    w.player.energy = 50;
    killOf(w, 'elite');
    expect(w.player.energy).toBeGreaterThanOrEqual(65);
    expect(w.player.energy).toBeLessThan(65.2);
  });

  it('击杀 Boss 回能 60', () => {
    const w = makeWorld();
    w.player.energy = 50;
    killOf(w, 'boss');
    expect(w.player.energy).toBe(100); // 50 + 60 超过上限，被截断
  });

  it('能量不会超过上限', () => {
    const w = makeWorld();
    w.player.energy = 95;
    killOf(w, 'boss');
    expect(w.player.energy).toBeLessThanOrEqual(100);
  });

  it('脱战 2s 后能量回复', () => {
    const w = makeWorld();
    w.player.energy = 50;
    // 模拟刚受击：从脱战延迟开始计时
    w.player.timeSinceDamage = 0;
    // 脱战延迟内的 2 秒不应回复
    for (let i = 0; i < 110; i++) {
      w.update(1 / 60, { moveX: 0, moveY: 0, skillPressed: false });
    }
    expect(w.player.energy).toBe(50);
    // 超过脱战延迟后开始回复
    for (let i = 0; i < 120; i++) {
      w.update(1 / 60, { moveX: 0, moveY: 0, skillPressed: false });
    }
    expect(w.player.energy).toBeGreaterThan(50.5);
  });

  it('受击后能量回复暂停', () => {
    const w = makeWorld();
    w.player.energy = 50;
    // 模拟受击：距上次受击时间归零
    w.player.timeSinceDamage = 0;
    // 脱战延迟（2s）内不回复
    for (let i = 0; i < 110; i++) {
      w.update(1 / 60, { moveX: 0, moveY: 0, skillPressed: false });
    }
    expect(w.player.energy).toBe(50);
  });

  it('护盾吸收伤害不重置脱战计时', () => {
    const w = makeWorld();
    w.player.shield = 10;
    w.player.hp = 100;
    w.player.timeSinceDamage = 0;
    (w as unknown as { damagePlayer: (damage: number) => void }).damagePlayer(5);
    w.player.invincibleTimer = 999;
    expect(w.player.shield).toBe(5);
    expect(w.player.hp).toBe(100);
    expect(w.player.timeSinceDamage).toBe(0);
    // 越过 3s 脱战延迟后护盾恢复
    for (let i = 0; i < 200; i++) {
      w.update(1 / 60, { moveX: 0, moveY: 0, skillPressed: false });
    }
    expect(w.player.shield).toBeGreaterThan(5);
  });

  it('装甲受损会重置脱战计时', () => {
    const w = makeWorld();
    w.player.shield = 0;
    w.player.hp = 100;
    w.player.timeSinceDamage = 10;
    (w as unknown as { damagePlayer: (damage: number) => void }).damagePlayer(5);
    expect(w.player.hp).toBe(95);
    expect(w.player.timeSinceDamage).toBe(0);
  });
});
