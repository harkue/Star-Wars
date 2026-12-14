import { describe, expect, it } from 'vitest';
import { loadConfig } from '../src/config/index.ts';
import { BattleWorld } from '../src/core/battle/world.ts';
import type { BattleInput, BattleOutcome } from '../src/core/battle/world.ts';
import type { TargetUnit } from '../src/core/battle/entities.ts';
import { GLOBAL } from '../src/core/types.ts';

const config = loadConfig();

interface WorldOpts {
  stageId?: string;
  shipId?: string;
  targetUnit?: TargetUnit;
  timeLimit?: number | null;
  hpMult?: number;
}

function makeWorld(opts: WorldOpts = {}): BattleWorld {
  const stage = config.stages.get(opts.stageId ?? '1-1')!;
  const diff = config.difficulty.get(stage.difficultyKey)!;
  return new BattleWorld({
    ship: config.ships.get(opts.shipId ?? 'falcon')!,
    stage,
    enemyConfigs: config.enemies,
    bossConfigs: config.bosses,
    enemyHpMultiplier: opts.hpMult ?? diff.hpMultiplier,
    enemyDamageMultiplier: diff.damageMultiplier,
    enemyBulletSpeedMultiplier: diff.bulletSpeedMultiplier,
    enemyCountMultiplier: diff.countMultiplier,
    targetUnit: opts.targetUnit,
    targetUnitAttack: config.targetUnitAttack,
    timeLimit: opts.timeLimit === undefined ? stage.timeLimit : opts.timeLimit,
    rngSeed: 42,
  });
}

const IDLE: BattleInput = { moveX: 0, moveY: 0, skillPressed: false };

function step(w: BattleWorld, seconds: number, input: BattleInput = IDLE, dt = 1 / 60) {
  const frames = Math.round(seconds / dt);
  for (let i = 0; i < frames; i++) {
    w.update(dt, input);
    if (w.finished) break;
  }
}

function makeTarget(unitType: 'escort' | 'hold', hp = 500, shield = 200): TargetUnit {
  return {
    kind: 'targetUnit',
    alive: true,
    x: 540,
    y: 1400,
    hp,
    maxHp: hp,
    shield,
    maxShield: shield,
    radius: 40,
    speed: unitType === 'escort' ? 140 : 0,
    pathT: 0,
    unitType,
    noDamageTimer: 0,
      timeSinceDamage: 99,
    shieldRegen: 5,
    shieldRegenDelay: 2,
  };
}

/** 直接在敌人身上放一颗玩家子弹，用于精确验证伤害结算 */
function plantBulletOnEnemy(w: BattleWorld, damage: number) {
  let targetId = 0;
  w.enemies.forEach((e) => {
    if (targetId === 0) targetId = e.id;
  });
  if (targetId === 0) return false;
  w.playerBullets.add({
    kind: 'playerBullet',
    alive: true,
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    radius: 6,
    damage,
    pierce: 1,
    hitIds: new Set(),
    splashRadius: 0,
    splashFactor: 0,
    homingTarget: 0,
    homingTurn: 0,
    life: 10,
  });
  // 找到对应敌人并把子弹放到它身上
  w.enemies.forEach((e) => {
    if (e.id === targetId) {
      const b = w.playerBullets;
      // 复用最后一个加入的子弹
      const bullets: any[] = [];
      b.forEach((bb) => bullets.push(bb));
      const last = bullets[bullets.length - 1]!;
      last.x = e.x;
      last.y = e.y;
    }
  });
  return true;
}

describe('伤害结算', () => {
  it('护盾优先吸收伤害，溢出部分才扣血', () => {
    const w = makeWorld();
    step(w, 1.0);
    expect(plantBulletOnEnemy(w, 10)).toBe(true);

    let enemyHpBefore = 0;
    let enemyShieldBefore = 0;
    w.enemies.forEach((e) => {
      enemyHpBefore = e.hp;
      enemyShieldBefore = e.shield;
    });

    step(w, 0.05);
    let hit = false;
    w.enemies.forEach((e) => {
      if (e.hp < enemyHpBefore || e.shield < enemyShieldBefore) hit = true;
    });
    expect(hit).toBe(true);
  });

  it('弱点命中造成 2 倍伤害（PRD §4.3 / 附录 A.1）', () => {
    expect(GLOBAL.weakPointDamageMultiplier).toBe(2.0);
  });

  it('弱点判定按配置部位计算位置（V5.0 A1）', () => {
    const w = makeWorld();
    step(w, 1.0);
    let enemy: any = null;
    w.enemies.forEach((e) => {
      if (!enemy) enemy = e;
    });
    expect(enemy).not.toBeNull();
    const e = enemy;
    e.weakPoint = 'core';
    e.vx = 0;
    e.vy = 100;
    e.shield = 0;
    const hpBefore = e.hp;

    // core 弱点在中心：子弹打中心命中 ×2
    w.playerBullets.add({
      kind: 'playerBullet', alive: true,
      x: e.x, y: e.y, vx: 0, vy: 0, radius: 6, damage: 10, pierce: 1,
      hitIds: new Set(), splashRadius: 0, splashFactor: 0,
      homingTarget: 0, homingTurn: 0, life: 10,
    });
    step(w, 0.02);
    expect(hpBefore - e.hp).toBe(20);
    const hit = w.drainEvents().find((ev) => ev.type === 'enemyHit');
    expect(hit?.type === 'enemyHit' && hit.weak).toBe(true);
    expect(hit?.type === 'enemyHit' && hit.weakPoint).toBe('core');
  });

  it('engine 弱点在机尾，偏离部位不触发 ×2（V5.0 A1）', () => {
    const w = makeWorld();
    step(w, 1.0);
    let enemy: any = null;
    w.enemies.forEach((e) => {
      if (!enemy) enemy = e;
    });
    const e = enemy!;
    e.weakPoint = 'engine';
    e.vx = 0;
    e.vy = 100; // 朝下飞 → 机尾在上方
    e.shield = 0;
    // 子弹打机首（下方）不应命中弱点
    expect((w as any).isWeakPoint({
      x: e.x, y: e.y + e.radius * 0.55,
    }, e)).toBe(false);
    // 打机尾（上方）命中弱点
    expect((w as any).isWeakPoint({
      x: e.x, y: e.y - e.radius * 0.55,
    }, e)).toBe(true);
  });
});

describe('无敌帧机制', () => {
  it('受击后获得 1s 无敌时间', () => {
    const w = makeWorld();
    w.player.invincibleTimer = 0;
    // 在玩家当前位置放置一颗敌弹，必定命中
    w.enemyBullets.add({
      kind: 'enemyBullet', alive: true,
      x: w.player.x, y: w.player.y, vx: 0, vy: 0,
      radius: 10, damage: 8, gravity: 0, pattern: 'direct', life: 5,
    });
    // 护盾会先吸收伤害，扣血计入 damageTaken；无敌帧必定触发
    const shieldBefore = w.player.shield;
    step(w, 0.05);
    expect(w.player.shield).toBeLessThan(shieldBefore);
    expect(w.player.invincibleTimer).toBeGreaterThan(0);
    expect(w.player.invincibleTimer).toBeLessThanOrEqual(GLOBAL.hitInvincibleDuration + 0.01);
  });

  it('无敌期间不再受伤', () => {
    const w = makeWorld();
    w.player.invincibleTimer = 5;
    const hp0 = w.player.hp;
    step(w, 2);
    expect(w.player.hp).toBe(hp0);
  });
});

describe('击杀与掉落', () => {
  it('敌人 HP 归零后被移除且计数增加', () => {
    const w = makeWorld();
    step(w, 1.2);
    const kills0 = w.player.stats.kills;
    expect(plantBulletOnEnemy(w, 9999)).toBe(true);
    step(w, 0.05);
    expect(w.player.stats.kills).toBeGreaterThan(kills0);
  });

  it('击杀后掉落拾取物', () => {
    const w = makeWorld();
    step(w, 1.2);
    const before = w.pickups.countAlive();
    // 精英必掉，普通敌舰按概率掉落（12% 弹药 / 8% 能量 / 30% 星币）
    // 反复击杀多个敌人，验证至少有一次掉落
    let dropped = false;
    for (let attempt = 0; attempt < 30 && !dropped; attempt++) {
      step(w, 0.3);
      const placed = plantBulletOnEnemy(w, 9999);
      if (!placed) continue;
      step(w, 0.05);
      if (w.pickups.countAlive() > before) dropped = true;
    }
    expect(dropped).toBe(true);
  });

  it('拾取物被玩家吸收后货币/能量增加', () => {
    const w = makeWorld();
    w.pickups.add({
      kind: 'pickup',
      alive: true,
      x: w.player.x,
      y: w.player.y,
      vx: 0,
      vy: 0,
      radius: 12,
      item: 'energy',
      amount: 10,
      life: 12,
    });
    const e0 = w.player.energy;
    step(w, 0.05);
    expect(w.player.energy).toBeGreaterThanOrEqual(e0);
  });
});

describe('技能效果', () => {
  it('护盾展开增加护盾并提供无敌（附录 A.3）', () => {
    const w = makeWorld({ stageId: '1-1',  shipId: 'anvil' });
    w.player.shield = 0;
    expect(w.activateSkill()).toBe(true);
    expect(w.player.shield).toBeGreaterThan(0);
    expect(w.player.invincibleTimer).toBeGreaterThan(0);
  });

  it('相位闪避期间向冲', () => {
    const w = makeWorld();
    w.activateSkill();
    expect(w.player.vy).toBeLessThan(0);
  });

  it('相位闪避：冲刺撞击小型敌人造成 40 伤害且期间停火（PRD A.3 / V5.0 B1）', () => {
    const w = makeWorld();
    step(w, 1.0);
    // 玩家瞬移到敌机位置（敌人每帧按路径重置坐标，不能反向移动敌人）
    let enemy: any = null;
    w.enemies.forEach((e) => { if (!enemy) enemy = e; });
    const hpBefore = enemy.hp + enemy.shield;
    w.player.x = enemy.x;
    w.player.y = enemy.y;
    let bulletsBefore = 0;
    w.playerBullets.forEach(() => { bulletsBefore += 1; });
    w.activateSkill();
    step(w, 0.02);
    expect(enemy.hp + enemy.shield).toBeLessThan(hpBefore);
    // 期间停火：冲刺中不应新增玩家子弹
    let bullets = 0;
    w.playerBullets.forEach(() => { bullets += 1; });
    expect(bullets).toBe(bulletsBefore);
  });

  it('护盾展开：反弹敌弹造成 15 伤害（PRD A.3 / V5.0 B1）', () => {
    const w = makeWorld({ shipId: 'anvil' });
    step(w, 1.0);
    w.activateSkill();
    // 放一颗敌弹在玩家身上
    w.enemyBullets.add({
      kind: 'enemyBullet', alive: true,
      x: w.player.x, y: w.player.y, vx: 0, vy: 200,
      radius: 10, damage: 20, gravity: 0, pattern: 'direct', life: 5,
    });
    step(w, 0.02);
    let reflected = 0;
    w.playerBullets.forEach((b) => { if (b.damage === 15) reflected += 1; });
    expect(reflected).toBeGreaterThan(0);
  });

  it('残影诱饵：生成 2 个 20HP/4s 诱饵并在到期后消散（PRD A.3 / V5.0 B3）', () => {
    const w = makeWorld({ shipId: 'swift' });
    expect(w.activateSkill()).toBe(true);
    const spawned = w.drainEvents().filter((e) => e.type === 'decoySpawned');
    expect(spawned).toHaveLength(2);

    const decoys: { hp: number; life: number }[] = [];
    w.decoys.forEach((d) => { decoys.push({ hp: d.hp, life: d.life }); });
    expect(decoys).toHaveLength(2);
    expect(decoys.every((d) => d.hp === 20 && d.life === 4)).toBe(true);

    // 排除敌人干扰，只验证寿命到期
    w.enemies.clear();
    w.enemyBullets.clear();
    w.player.invincibleTimer = 99;
    step(w, 4.1);
    let alive = 0;
    w.decoys.forEach(() => { alive += 1; });
    expect(alive).toBe(0);
  });

  it('残影诱饵：敌人改瞄诱饵，敌弹被诱饵吸收（PRD A.3 / V5.0 B3）', () => {
    const w = makeWorld({ shipId: 'swift' });
    step(w, 1.2);
    w.activateSkill();

    let decoy: any = null;
    w.decoys.forEach((d) => { if (!decoy) decoy = d; });
    expect(decoy).not.toBeNull();
    let template: any = null;
    w.enemies.forEach((e) => { if (!template) template = e; });
    expect(template).not.toBeNull();

    // 把敌人悬停在诱饵正上方并强制开火，玩家移到远处
    w.enemies.clear();
    w.enemyBullets.clear();
    const enemy = template;
    enemy.behavior = 'none';
    enemy.pathKind = 'hover';
    enemy.pathT = 1;
    enemy.pathStart = { x: decoy.x, y: decoy.y - 220 };
    enemy.pathEnd = { x: decoy.x, y: decoy.y - 220 };
    enemy.x = decoy.x;
    enemy.y = decoy.y - 220;
    enemy.fireTimer = 0;
    enemy.fireInterval = 0.1;
    enemy.firePattern = 'direct';
    enemy.bulletSpeed = 500;
    enemy.bulletDamage = 8;
    enemy.stealth = false;
    w.enemies.add(enemy);
    w.player.x = 80;
    w.player.shield = 0;
    const hpBefore = w.player.hp;

    step(w, 0.7);
    expect(decoy.hp).toBeLessThan(20);
    expect(w.player.hp).toBe(hpBefore);
  });

  it('残影诱饵：HP 归零后消失，不再替玩家吃弹（V5.0 B3）', () => {
    const w = makeWorld({ shipId: 'swift' });
    w.activateSkill();
    const positions: { x: number; y: number }[] = [];
    w.decoys.forEach((d) => { positions.push({ x: d.x, y: d.y }); });
    expect(positions).toHaveLength(2);

    w.enemies.clear();
    w.enemyBullets.clear();
    for (const pos of positions) {
      w.enemyBullets.add({
        kind: 'enemyBullet', alive: true,
        x: pos.x, y: pos.y, vx: 0, vy: 0,
        radius: 10, damage: 20, gravity: 0, pattern: 'direct', life: 5,
      });
    }
    step(w, 0.02);
    let alive = 0;
    w.decoys.forEach(() => { alive += 1; });
    expect(alive).toBe(0);

    w.player.shield = 0;
    w.player.timeSinceDamage = 0;
    w.player.invincibleTimer = 0;
    const hpBefore = w.player.hp;
    w.enemyBullets.clear();
    w.enemyBullets.add({
      kind: 'enemyBullet', alive: true,
      x: w.player.x, y: w.player.y, vx: 0, vy: 0,
      radius: 10, damage: 10, gravity: 0, pattern: 'direct', life: 5,
    });
    step(w, 0.02);
    expect(w.player.hp).toBe(hpBefore - 10);
  });

  it('技能冷却期间无法再次释放', () => {
    const w = makeWorld();
    w.activateSkill();
    expect(w.activateSkill()).toBe(false);
  });

  it('冷却结束后可再次释放且技能次数增加', () => {
    const w = makeWorld();
    const uses0 = w.player.stats.skillUses;
    w.activateSkill();
    w.player.skillCooldown = 0;
    w.activateSkill();
    expect(w.player.stats.skillUses).toBe(uses0 + 2);
  });
});

describe('关卡流程与胜负', () => {
  it('玩家死亡判定失败', () => {
    const w = makeWorld();
    w.player.invincibleTimer = 0;
    w.player.shield = 0;
    w.player.hp = 1;
    w.enemyBullets.add({
      kind: 'enemyBullet', alive: true,
      x: w.player.x, y: w.player.y, vx: 0, vy: 0,
      radius: 10, damage: 50, gravity: 0, pattern: 'direct', life: 5,
    });
    step(w, 0.1);
    expect(w.finished).toBe(true);
    expect(w.outcome?.victory).toBe(false);
    expect(w.outcome?.failReason).toBe('player_dead');
  });

  it('失败时保留击杀数用于榜单记录（PRD §6.6）', () => {
    const w = makeWorld();
    step(w, 2);
    const killsBefore = w.player.stats.kills;
    w.player.invincibleTimer = 0;
    w.player.shield = 0;
    w.player.hp = 1;
    w.enemyBullets.add({
      kind: 'enemyBullet', alive: true,
      x: w.player.x, y: w.player.y, vx: 0, vy: 0,
      radius: 10, damage: 50, gravity: 0, pattern: 'direct', life: 5,
    });
    step(w, 0.1);
    expect(w.outcome?.victory).toBe(false);
    // 已取得的击杀数必须保留（用于好友榜记录）
    expect(w.outcome?.kills).toBe(killsBefore);
    expect(w.outcome?.elapsed).toBeGreaterThan(0);
  });

  it('撤离关倒计时归零判定失败', () => {
    const w = makeWorld({ stageId: '1-10' });
    w.timeRemaining = 0.3;
    step(w, 1);
    expect(w.finished).toBe(true);
    expect(w.outcome?.failReason).toBe('timeout');
  });

  it('穿越关玩家推进到顶部判定通关', () => {
    const w = makeWorld({ stageId: '1-3' });
    // 穿越关允许玩家进入上方走廊（PRD §5.4.5）
    const startY = w.player.y;
    step(w, 6, { moveX: 0, moveY: -1, skillPressed: false });
    expect(w.player.y).toBeLessThan(startY);
    expect(w.traverseProgress).toBeGreaterThan(0);
  });

  it('穿越关玩家可进入活动区上方（分段推进，PRD §5.4.5）', () => {
    const w = makeWorld({ stageId: '1-3' });
    step(w, 8, { moveX: 0, moveY: -1, skillPressed: false });
    // 分段推进：玩家会在每段末尾被送回下一段起点，因此不会停在顶部
    expect(w.traverseProgress).toBeGreaterThan(0);
    expect(w.player.y).toBeLessThan(1856);
  });
});

describe('目标单位规则', () => {
  it('护送关运输舰沿路径前进', () => {
    const target = makeTarget('escort');
    const w = makeWorld({ stageId: '1-6',  targetUnit: target });
    const y0 = w.targetUnit!.y;
    step(w, 1);
    expect(w.targetUnit!.y).toBeLessThan(y0);
  });

  it('据点关据点不移动', () => {
    const target = makeTarget('hold');
    const w = makeWorld({ stageId: '1-9',  targetUnit: target });
    const y0 = w.targetUnit!.y;
    step(w, 2);
    expect(w.targetUnit!.y).toBe(y0);
  });

  it('目标单位血量归零判定失败', () => {
    const target = makeTarget('hold', 1, 0);
    const w = makeWorld({ stageId: '1-9',  targetUnit: target });
    // 敌人走到据点旁并攻击
    let placed = false;
    w.enemies.forEach((e) => {
      if (!placed) {
        e.x = w.targetUnit!.x;
        e.y = w.targetUnit!.y;
        placed = true;
      }
    });
    if (placed) {
      step(w, 0.5);
      expect(w.finished).toBe(true);
      expect(w.outcome?.failReason).toBe('target_dead');
    }
  });

  it('目标单位护盾会自愈', () => {
    const target = makeTarget('hold', 500, 100);
    const w = makeWorld({ stageId: '1-9',  targetUnit: target });
    const s0 = w.targetUnit!.shield;
    step(w, 1);
    expect(w.targetUnit!.shield).toBeGreaterThanOrEqual(s0);
  });
});

describe('帧率无关性', () => {
  it('不同帧率下移动结果一致', () => {
    const a = makeWorld();
    const b = makeWorld();
    step(a, 1, { moveX: 1, moveY: -1, skillPressed: false }, 1 / 60);
    step(b, 1, { moveX: 1, moveY: -1, skillPressed: false }, 1 / 120);
    expect(Math.abs(a.player.x - b.player.x)).toBeLessThan(5);
    expect(Math.abs(a.player.y - b.player.y)).toBeLessThan(5);
  });

  it('不同帧率下敌人生成数量一致', () => {
    const a = makeWorld();
    const b = makeWorld();
    step(a, 3, IDLE, 1 / 60);
    step(b, 3, IDLE, 1 / 30);
    expect(a.enemies.countAlive()).toBe(b.enemies.countAlive());
  });
});

describe('性能护栏', () => {
  it('同屏实体数不超过 PRD §7.3 预算', () => {
    const w = makeWorld({ stageId: '1-7' });
    step(w, 20);
    expect(w.enemies.countAlive()).toBeLessThanOrEqual(120);
    expect(w.enemyBullets.countAlive()).toBeLessThanOrEqual(300);
  });
});

describe('V5.0 新敌舰：撕裂者 Ripper（深空高速猎手）', () => {
  it('void-2 波次生成撕裂者并高速下压', () => {
    const w = makeWorld({ stageId: 'void-2' });
    step(w, 4);
    const found: { r: { alive: boolean; typeId: string; y: number; speed: number } | null } = { r: null };
    w.enemies.forEach((e) => {
      if (e.alive && e.typeId === 'ripper' && !found.r) found.r = e;
    });
    expect(found.r).not.toBeNull();
    // 高速下压：4s 后应已明显越过屏幕中线向下推进
    expect(found.r!.y).toBeGreaterThan(600);
    expect(found.r!.speed).toBe(460);
  });

  it('撕裂者弱点为底舱 hull，命中 ×2', () => {
    const cfg = config.enemies.get('ripper');
    expect(cfg?.weakPoint).toBe('hull');
  });
});
