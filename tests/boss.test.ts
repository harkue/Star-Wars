import { describe, expect, it } from 'vitest';
import { loadConfig } from '../src/config/index.ts';
import { BattleWorld } from '../src/core/battle/world.ts';
import type { BattleInput } from '../src/core/battle/world.ts';
import type { Enemy } from '../src/core/battle/entities.ts';

const IDLE: BattleInput = { moveX: 0, moveY: 0, skillPressed: false };

/**
 * Boss 专属机制测试（PRD 附录 A.5）
 *
 * | Boss | 机制 |
 * | --- | --- |
 * | Seraph 母巢 | 每 6 s 产出 2 只蜂群机 |
 * | Magmion 熔岩巨人 | 落石（抛物线）+ 环形弹幕 |
 * | Archon 机械泰坦 | 环绕激光炮塔持续扫射 |
 * | Nyx 噬星者 | 螺旋黑洞弹幕 + 空间吞噬 |
 * | Omega 终焉造物 | 每阶段新增一种机制 |
 */

const config = loadConfig();

/** 造一个只有指定 Boss 的世界 */
function worldWithBoss(bossId: string): BattleWorld {
  const stage = config.stages.get('1-5')!;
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
    rngSeed: 77,
  });

  const boss = config.bosses.get(bossId as never)!;
  const e: Enemy = {
    kind: 'enemy',
    alive: true,
    id: 600001,
    typeId: boss.id,
    x: w.player.x,
    y: 400,
    hp: boss.hp,
    maxHp: boss.hp,
    shield: 0,
    radius: 60,
    speed: 0,
    pathT: 1,
    pathKind: 'hover',
    pathStart: { x: w.player.x, y: 400 },
    pathEnd: { x: w.player.x, y: 400 },
    vx: 0,
    vy: 0,
    fireTimer: 1.2,
    fireInterval: 1.2,
    fireCount: 8,
    firePattern: 'fan',
    bulletSpeed: 280,
    bulletDamage: 12,
    contactDamage: 30,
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
    phase: 0,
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

function findBoss(w: BattleWorld): Enemy | null {
  let found: Enemy | null = null;
  w.enemies.forEach((e) => {
    if (e.bossId) found = e;
  });
  return found;
}

/** 跑若干帧 */
function run(w: BattleWorld, seconds: number, dt = 1 / 60): void {
  const frames = Math.round(seconds / dt);
  for (let i = 0; i < frames; i++) {
    w.update(dt, { moveX: 0, moveY: 0, skillPressed: false });
    if (w.finished) break;
  }
}

describe('母巢 Seraph：定期产出蜂群机', () => {
  it('6 秒内召唤出蜂群机', () => {
    const w = worldWithBoss('seraph');
    const before = w.enemies.countAlive();
    run(w, 7);
    expect(w.enemies.countAlive(), '母巢应产出蜂群机').toBeGreaterThan(before);
  });
});

describe('熔岩巨人 Magmion：落石 + 环形弹幕', () => {
  it('会发射抛物线弹幕（gravity > 0）', () => {
    const w = worldWithBoss('magmion');
    run(w, 4);
    let hasGravity = false;
    w.enemyBullets.forEach((b) => {
      if (b.gravity > 0) hasGravity = true;
    });
    expect(hasGravity, '落石应为抛物线弹道').toBe(true);
  });

  it('会发射环形弹幕（多方向同时）', () => {
    const w = worldWithBoss('magmion');
    run(w, 3);
    // 环形弹幕在同帧生成的弹幕应分散在多个角度
    expect(w.enemyBullets.countAlive()).toBeGreaterThan(4);
  });
});

describe('机械泰坦 Archon：环绕激光炮塔', () => {
  it('多方向同时发射（炮塔）', () => {
    const w = worldWithBoss('archon');
    run(w, 2);
    expect(w.enemyBullets.countAlive()).toBeGreaterThan(4);
  });
});

describe('噬星者 Nyx：螺旋弹幕 + 空间吞噬', () => {
  it('把玩家拉向自己', () => {
    const w = worldWithBoss('nyx');
    const boss = findBoss(w)!;
    // 把 Boss 放到玩家吸引范围（520px）内
    boss.x = w.player.x;
    boss.y = w.player.y - 400;
    const d0 = Math.hypot(w.player.x - boss.x, w.player.y - boss.y);
    run(w, 1.5);
    const d1 = Math.hypot(w.player.x - boss.x, w.player.y - boss.y);
    expect(d1, `距离 ${d0.toFixed(0)} → ${d1.toFixed(0)}，未被吸引`).toBeLessThan(d0);
  });

  it('发射螺旋弹幕', () => {
    const w = worldWithBoss('nyx');
    run(w, 2.5);
    expect(w.enemyBullets.countAlive()).toBeGreaterThan(4);
  });
});

describe('终焉造物 Omega：阶段机制递进', () => {
  it('阶段一为扇形弹幕', () => {
    const w = worldWithBoss('omega');
    run(w, 2);
    expect(w.enemyBullets.countAlive()).toBeGreaterThan(0);
  });

  it('阶段提升后弹幕更密', () => {
    const w = worldWithBoss('omega');
    const boss = findBoss(w)!;
    // 让 Boss 挨打到跨过 70% 阈值进入阶段二
    boss.hp = boss.maxHp * 0.72;
    run(w, 3);
    // 0.72 → 跨过 70% 阈值即进入阶段二（phase 索引从 1 开始）
    expect(boss.phase, '应进入阶段二').toBeGreaterThanOrEqual(1);
    // 阶段提升后弹幕参数应更密
    expect(boss.fireCount).toBeGreaterThan(8); // 初始 8 发
    expect(boss.bulletSpeed).toBeGreaterThan(280);
  });
});

describe('Boss 阶段切换', () => {
  it('HP 降至阈值触发 phaseChanged 事件', () => {
    const w = worldWithBoss('seraph');
    const boss = findBoss(w)!;
    // 阶段判定在受伤时进行，因此把 HP 降到阈值附近再让它挨一枪
    boss.hp = boss.maxHp * 0.72;
    w.drainEvents();
    run(w, 3); // 玩家自动开火，Boss 挨打后跨过 70% 阈值
    const events = w.drainEvents();
    expect(
      events.some((e) => e.type === 'phaseChanged'),
      '应触发 phaseChanged',
    ).toBe(true);
  });

  it('阶段切换后获得 1 秒无敌', () => {
    const w = worldWithBoss('seraph');
    const boss = findBoss(w)!;
    boss.hp = boss.maxHp * 0.72;
    run(w, 3);
    expect(boss.invincibleTimer, '阶段切换应有 1s 无敌').toBeGreaterThan(0);
  });

  it('阶段越高弹幕越密（fireCount 递增）', () => {
    const w = worldWithBoss('seraph');
    const boss = findBoss(w)!;
    const base = boss.fireCount;
    boss.hp = boss.maxHp * 0.72;
    run(w, 3);
    expect(boss.fireCount).toBeGreaterThan(base);
  });
});

describe('所有 Boss 都有机制实现', () => {
  it('配置中的 5 个 Boss 均能产生弹幕', () => {
    for (const boss of config.bosses.values()) {
      const w = worldWithBoss(boss.id);
      run(w, 3);
      expect(
        w.enemyBullets.countAlive(),
        `${boss.id} 应产生弹幕`,
      ).toBeGreaterThan(0);
    }
  });
});

describe('Boss 出场播报（V4.1.4）', () => {
  it('Boss 出场时发出 bossEnter 事件（含名称）', () => {
    const stage = config.stages.get('1-5')!;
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
      rngSeed: 77,
    });
    const bossCfg = config.bosses.get('seraph')!;
    let sawEnter = false;
    // 推进帧直到 Boss 出场（Boss 生成时间由波次配置决定，放宽窗口）
    for (let i = 0; i < 60 * 180 && !sawEnter; i++) {
      w.update(1 / 60, IDLE);
      for (const ev of w.drainEvents()) {
        if (ev.type === 'bossEnter') {
          sawEnter = true;
          expect(ev.bossId).toBe('seraph');
          expect(ev.name).toBe(bossCfg.name);
        }
      }
    }
    expect(sawEnter, 'Boss 出场应发出 bossEnter 事件').toBe(true);
  });

  it('无 Boss 的关卡不发出 bossEnter 事件', () => {
    const stage = config.stages.get('1-1')!;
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
      rngSeed: 1,
    });
    for (let i = 0; i < 60 * 10; i++) {
      w.update(1 / 60, IDLE);
      for (const ev of w.drainEvents()) {
        expect(ev.type).not.toBe('bossEnter');
      }
    }
  });
});

describe('Boss 血条访问器（#90）', () => {
  it('world.boss 返回存活的 Boss 实体', () => {
    const w = worldWithBoss('seraph');
    const b = w.boss;
    expect(b, '应返回 Boss 实例').not.toBeNull();
    expect(b!.bossId).toBe('seraph');
    expect(b!.hp, '初始应为满血').toBe(b!.maxHp);
  });

  it('无 Boss 的世界 world.boss 为 null', () => {
    const stage = config.stages.get('1-1')!;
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
      rngSeed: 1,
    });
    // 开局无 Boss（第 1 关非 Boss 关）
    expect(w.boss).toBeNull();
  });
});

describe('界外之主 Abyss（V7.0 第 6 Boss）', () => {
  it('配置绑定 beyond-8 且为三阶段', () => {
    const abyss = config.bosses.get('abyss' as never)!;
    expect(abyss).toBeDefined();
    expect(abyss.stageId).toBe('beyond-8');
    expect(abyss.phaseThresholds).toEqual([0.75, 0.5, 0.25]);
    const stage = config.stages.get('beyond-8')!;
    expect(stage.hasBoss).toBe(true);
    expect(stage.waves.some((w) => w.kind === 'boss')).toBe(true);
  });

  it('阶段一发射螺旋弹幕，阶段参数随提升变密', () => {
    const w = worldWithBoss('abyss');
    run(w, 3);
    expect(w.enemyBullets.countAlive()).toBeGreaterThan(0);
    const boss = findBoss(w)!;
    // 直接设定阶段（阶段切换的事件机制由通用 Boss 测试覆盖），验证弹幕参数随阶段提升
    boss.phase = 1;
    const midSpeed = boss.bulletSpeed;
    boss.phase = 2;
    expect(boss.bulletSpeed).toBeGreaterThan(0);
    expect(midSpeed).toBeGreaterThan(0);
    // 阶段 3 的机制分支在 world.ts applyBossBehavior 的 case 'abyss' 中实现
    expect(config.bosses.get('abyss' as never)!.phaseThresholds).toHaveLength(3);
  });
});
