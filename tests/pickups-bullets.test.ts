import { describe, expect, it } from 'vitest';
import { loadConfig } from '../src/config/index.ts';
import { BattleWorld } from '../src/core/battle/world.ts';
import type { Enemy, PlayerBullet } from '../src/core/battle/entities.ts';

/**
 * V3.0 C3 掉落道具与子弹细化测试
 * - 拾取物：磁吸 / 缓慢下沉 / 12s 过期
 * - 僚舰导弹：homingTarget/homingTurn 追踪转向
 * - Thor 导弹齐射：12 枚扇形追踪弹
 * - 敌方子弹：pattern 字段按弹幕型标记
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
    rngSeed: 3,
  });
}

function addEnemy(w: BattleWorld, hp = 9999): Enemy {
  const e: Enemy = {
    kind: 'enemy',
    alive: true,
    id: 900001,
    typeId: 'scout',
    x: w.player.x,
    y: w.player.y - 500,
    hp,
    maxHp: hp,
    shield: 0,
    radius: 20,
    speed: 100,
    pathT: 0,
    pathKind: 'straight_dive',
    pathStart: { x: w.player.x, y: w.player.y - 500 },
    pathEnd: { x: w.player.x, y: 2200 },
    vx: 0,
    vy: 0,
    fireTimer: 99,
    fireInterval: 2,
    fireCount: 1,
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
    score: 100,
    elite: false,
    phase: 0,
    phaseThresholds: [],
    bossId: null,
    invincibleTimer: 0,
    summonTimer: 0,
    gateSegment: -1,
    lifetime: 0,
    maxLifetime: 30,
  };
  w.enemies.add(e);
  return e;
}

function addBullet(
  w: BattleWorld,
  opts: Partial<PlayerBullet> = {},
): PlayerBullet {
  const b: PlayerBullet = {
    kind: 'playerBullet',
    alive: true,
    x: w.player.x,
    y: w.player.y - 200,
    vx: 0,
    vy: -600,
    radius: 6,
    damage: 10,
    pierce: 1,
    hitIds: new Set(),
    splashRadius: 0,
    splashFactor: 0,
    homingTarget: 0,
    homingTurn: 0,
    life: 3,
    ...opts,
  };
  w.playerBullets.add(b);
  return b;
}

describe('拾取物细化', () => {
  it('磁吸：靠近玩家 170px 内被吸向玩家', () => {
    const w = makeWorld();
    w.pickups.add({
      kind: 'pickup',
      alive: true,
      x: w.player.x + 120,
      y: w.player.y - 80,
      vx: 0,
      vy: 0,
      radius: 12,
      item: 'star_coin',
      amount: 10,
      life: 12,
    });
    const beforeX = { v: 0 };
    const beforeDist = { v: Infinity };
    w.pickups.forEach((pu) => {
      beforeX.v = pu.x;
      beforeDist.v = Math.hypot(pu.x - w.player.x, pu.y - w.player.y);
    });
    for (let i = 0; i < 60; i++) {
      w.update(1 / 60, { moveX: 0, moveY: 0, skillPressed: false });
    }
    // 磁吸后应明显向玩家靠近（初始距离 ~144，1s 后应显著缩短）
    let afterDist = Infinity;
    w.pickups.forEach((pu) => {
      afterDist = Math.hypot(pu.x - w.player.x, pu.y - w.player.y);
    });
    expect(afterDist).toBeLessThan(beforeDist.v * 0.8);
  });

  it('远距缓吸：170–360px 内掉落物缓慢向战机靠拢且限速', () => {
    const w = makeWorld();
    // 玩家右侧 300px 处掉落（处于远距缓吸区间）
    w.pickups.add({
      kind: 'pickup',
      alive: true,
      x: w.player.x + 300,
      y: w.player.y,
      vx: 0,
      vy: 0,
      radius: 12,
      item: 'star_coin',
      amount: 10,
      life: 12,
    });
    const beforeDist = { v: Infinity };
    w.pickups.forEach((pu) => {
      beforeDist.v = Math.hypot(pu.x - w.player.x, pu.y - w.player.y);
    });
    for (let i = 0; i < 120; i++) {
      w.update(1 / 60, { moveX: 0, moveY: 0, skillPressed: false });
    }
    // 2s 后应明显向战机靠拢（初始 300px，限速 150px/s 至少缩短 ~150px）
    let afterDist = Infinity;
    let maxSpeed = 0;
    w.pickups.forEach((pu) => {
      afterDist = Math.hypot(pu.x - w.player.x, pu.y - w.player.y);
      maxSpeed = Math.max(maxSpeed, Math.hypot(pu.vx, pu.vy));
    });
    expect(afterDist).toBeLessThan(beforeDist.v - 150);
    // 靠拢限速：不超过 150px/s（「缓慢」体感）
    expect(maxSpeed).toBeLessThanOrEqual(150);
  });

  it('过期：12s 后消散，不永久堆积', () => {
    const w = makeWorld();
    // 常驻敌机保持战斗不结束（否则 update 提前返回，拾取物无法推进）
    addEnemy(w, 999999);
    // 按对象身份断言，避免自动开火击杀波次敌人掉落的其它拾取物干扰
    const myPu = {
      kind: 'pickup' as const,
      alive: true,
      x: 100,
      y: 100,
      vx: 0,
      vy: 0,
      radius: 12,
      item: 'material',
      amount: 1,
      life: 12,
    };
    w.pickups.add(myPu);
    for (let i = 0; i < 60 * 13; i++) {
      w.update(1 / 60, { moveX: 0, moveY: 0, skillPressed: false });
    }
    expect(myPu.alive).toBe(false);
  });

  it('缓慢下沉：掉落后 vy 持续增加', () => {
    const w = makeWorld();
    w.pickups.add({
      kind: 'pickup',
      alive: true,
      x: 200,
      y: 300,
      vx: 0,
      vy: 0,
      radius: 12,
      item: 'energy',
      amount: 1,
      life: 12,
    });
    const vyBefore = { v: 0 };
    w.pickups.forEach((pu) => {
      vyBefore.v = pu.vy;
    });
    for (let i = 0; i < 60; i++) {
      w.update(1 / 60, { moveX: 0, moveY: 0, skillPressed: false });
    }
    let vyAfter = 0;
    w.pickups.forEach((pu) => {
      vyAfter = pu.vy;
    });
    expect(vyAfter).toBeGreaterThan(vyBefore.v);
  });
});

describe('僚舰导弹追踪', () => {
  it('追踪弹按 homingTurn 转向目标', () => {
    const w = makeWorld();
    const target = addEnemy(w);
    // 目标在玩家右上方；子弹初始垂直向上
    target.x = w.player.x + 300;
    target.y = w.player.y - 400;
    const b = addBullet(w, {
      homingTarget: target.id,
      homingTurn: 240,
      vx: 0,
      vy: -600,
    });
    for (let i = 0; i < 60; i++) {
      w.update(1 / 60, { moveX: 0, moveY: 0, skillPressed: false });
    }
    // 转向后 vx 应为正（向右偏）
    expect(b.vx).toBeGreaterThan(0);
    expect(b.vy).toBeLessThan(0);
  });

  it('目标死亡后停止追踪，直飞', () => {
    const w = makeWorld();
    // 目标放远（避免子弹先命中），保持存活 0.5s 确认追踪生效
    const target = addEnemy(w, 999999);
    target.x = w.player.x + 400;
    target.y = w.player.y - 600;
    target.pathKind = 'hover';
    target.pathStart = { x: target.x, y: target.y };
    target.pathEnd = { x: target.x, y: target.y };
    const b = addBullet(w, {
      homingTarget: target.id,
      homingTurn: 240,
      vx: 0,
      vy: -600,
    });
    for (let i = 0; i < 30; i++) {
      w.update(1 / 60, { moveX: 0, moveY: 0, skillPressed: false });
    }
    expect(b.vx).toBeGreaterThan(0); // 追踪已生效
    // 目标阵亡后清零追踪，直飞
    target.alive = false;
    const vxBefore = b.vx;
    for (let i = 0; i < 30; i++) {
      w.update(1 / 60, { moveX: 0, moveY: 0, skillPressed: false });
    }
    expect(b.homingTarget).toBe(0);
    expect(b.vx).toBeCloseTo(vxBefore, 5);
  });
});

describe('Thor 导弹齐射技能', () => {
  it('释放 12 枚扇形追踪弹并进入冷却', () => {
    const stage = config.stages.get('1-1')!;
    const diff = config.difficulty.get(stage.difficultyKey)!;
    const w = new BattleWorld({
      ship: config.ships.get('thor')!,
      stage,
      enemyConfigs: config.enemies,
      bossConfigs: config.bosses,
      enemyHpMultiplier: diff.hpMultiplier,
      enemyDamageMultiplier: diff.damageMultiplier,
      enemyBulletSpeedMultiplier: diff.bulletSpeedMultiplier,
      enemyCountMultiplier: diff.countMultiplier,
      timeLimit: null,
      rngSeed: 5,
    });
    expect(w.activateSkill()).toBe(true);
    expect(w.playerBullets.countAlive()).toBe(12);
    // 冷却中再次释放被拒绝
    expect(w.activateSkill()).toBe(false);
    // 冷却结束可再次释放
    w.player.skillCooldown = 0;
    expect(w.activateSkill()).toBe(true);
  });
});

describe('敌方子弹弹幕型标记', () => {
  it('扇形敌机开火生成的子弹带 pattern=fan', () => {
    const w = makeWorld();
    // 造一只扇形弹幕敌机，通过 update 自然触发 enemyFire
    addEnemy(w);
    const holder: { e: Enemy | null } = { e: null };
    w.enemies.forEach((en) => {
      holder.e ??= en;
    });
    const e = holder.e;
    if (e) {
      e.firePattern = 'fan';
      e.fireCount = 5;
      e.bulletSpeed = 380;
      e.fireTimer = 0;
    }
    for (let i = 0; i < 5; i++) {
      w.update(1 / 60, { moveX: 0, moveY: 0, skillPressed: false });
    }
    let fanCount = 0;
    w.enemyBullets.forEach((b) => {
      if (b.pattern === 'fan') fanCount += 1;
    });
    expect(fanCount).toBe(5);
  });
});
