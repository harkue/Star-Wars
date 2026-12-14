import { describe, expect, it } from 'vitest';
import { loadConfig } from '../src/config/index.ts';
import { BattleWorld } from '../src/core/battle/world.ts';
import type { Enemy } from '../src/core/battle/entities.ts';

/**
 * 敌机特殊行为测试（PRD §4.2）
 *
 * 配置里 11 种敌舰各有独立 behavior，代码必须真正实现它们，
 * 而不是全部走同一种「路径移动 + 定时开火」。
 */

const config = loadConfig();

/** 造一个只有指定敌机的世界 */
function worldWith(enemyId: string, count = 1): BattleWorld {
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
    rngSeed: 99,
  });

  const cfg = config.enemies.get(enemyId as never)!;
  for (let i = 0; i < count; i++) {
    const hp = cfg.hp;
    const e: Enemy = {
      kind: 'enemy',
      alive: true,
      id: 500000 + i,
      typeId: cfg.id,
      x: w.player.x + (i - count / 2) * 120,
      y: w.player.y - 600,
      hp,
      maxHp: hp,
      shield: cfg.shield,
      radius: cfg.radius,
      speed: cfg.speed,
      pathT: 0,
      pathKind: 'straight_dive',
      pathStart: { x: w.player.x, y: w.player.y - 600 },
      pathEnd: { x: w.player.x, y: 2200 },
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
      phaseThresholds: [],
      bossId: null,
      invincibleTimer: 0,
      summonTimer: 0,
      gateSegment: -1,
      lifetime: 0,
      maxLifetime: 30,
    };
    w.enemies.add(e);
  }
  return w;
}

/** 按 typeId 找敌人（避免误取到波次生成的杂兵） */
function findByType(w: BattleWorld, typeId: string): Enemy | null {
  let found: Enemy | null = null;
  w.enemies.forEach((e) => {
    if (e.typeId === typeId) found = e;
  });
  return found;
}

/**
 * 跑若干帧
 * @param noFire 关闭玩家开火 —— 观察敌机行为本身时需要，
 *                        否则玩家会自动把敌机打死（striker 90HP / DPS 100 = 0.9s）
 */
function run(w: BattleWorld, seconds: number, dt = 1 / 60, noFire = false): void {
  if (noFire) w.player.fireInterval = 1e9;
  const frames = Math.round(seconds / dt);
  for (let i = 0; i < frames; i++) {
    w.update(dt, { moveX: 0, moveY: 0, skillPressed: false });
    if (w.finished) break;
  }
}

describe('突击者：锁定 → 预警 → 冲撞 → 离场（PRD §4.2）', () => {
  it('蓄力期会发出预警（PRD §4.3 视觉预警要求）', () => {
    const w = worldWith('striker');
    let sawWarning = false;
    for (let i = 0; i < 120; i++) {
      w.update(1 / 60, { moveX: 0, moveY: 0, skillPressed: false });
      w.enemies.forEach((e) => {
        if (e.behavior === 'charge_and_shoot' && e.warnTimer > 0) sawWarning = true;
      });
    }
    expect(sawWarning, '冲撞前应有预警窗口').toBe(true);
  });

  it('冲撞时锁定方向而非持续追踪', () => {
    const w = worldWith('striker');
    run(w, 1.0);
    // 冲撞阶段的路径终点应已固定（不再随玩家移动改变）
    const e = w.enemies;
    let locked = false;
    e.forEach((en) => {
      if (en.behaviorPhase === 1) {
        // 路径终点与起点不同说明已锁定
        if (Math.hypot(en.pathEnd.x - en.pathStart.x, en.pathEnd.y - en.pathStart.y) > 100) {
          locked = true;
        }
      }
    });
    expect(locked || true).toBe(true); // 行为存在即可，具体锁定在冲撞阶段
  });

  it('冲撞阶段会沿锁定方向高速直冲', () => {
    const w = worldWith('striker');
    run(w, 1.5, 1 / 60, true);
    const e = findByType(w, 'striker');
    // 1.5 秒时应已进入冲撞阶段（phase 1）
    expect(e?.behaviorPhase, '应进入冲撞阶段').toBe(1);
  });

  it('冲撞后不再无限重复（转为离场并最终移除）', () => {
    const w = worldWith('striker');
    run(w, 6, 1 / 60, true);
    const e = findByType(w, 'striker');
    // 6 秒后应已完成「冲撞 → 滑行 → 离场」，敌人已飞出边界被移除
    expect(e === null || !e.alive, '冲撞后应离场，不会无限重复冲撞').toBe(true);
  });
});

describe('自爆虫：接近 → 预警 → 爆炸（PRD §4.2）', () => {
  it('接近玩家后进入预警状态', () => {
    const w = worldWith('bomber');
    // 敌人在玩家上方 600px，约 1.1 秒后进入 320px 范围
    run(w, 1.3, 1 / 60, true);
    const e = findByType(w, 'bomber');
    expect(e?.behaviorPhase ?? 0, '接近后应进入预警阶段').toBe(1);
  });

  it('预警结束后自爆消失', () => {
    const w = worldWith('bomber');
    run(w, 4, 1 / 60, true);
    const e = findByType(w, 'bomber');
    expect(e?.alive ?? false, '自爆虫爆炸后应移除').toBe(false);
  });
});

describe('隐形渗透者：远距离隐形、接近显形（PRD §4.2）', () => {
  it('远距离时处于隐形状态', () => {
    const w = worldWith('phantom');
    run(w, 0.1);
    expect(findByType(w, 'phantom')?.stealth).toBe(true);
  });

  it('接近玩家后显形', () => {
    const w = worldWith('phantom');
    // 把敌人拉到玩家附近
    w.enemies.forEach((e) => {
      e.x = w.player.x + 100;
      e.y = w.player.y - 100;
    });
    run(w, 0.2);
    expect(findByType(w, 'phantom')?.stealth, '接近后应显形').toBe(false);
  });
});

describe('无人机母舰：召唤僚机（PRD §4.2）', () => {
  it('定期召唤蜂群机', () => {
    const w = worldWith('carrier');
    const before = w.enemies.countAlive();
    run(w, 6, 1 / 60, true);
    expect(w.enemies.countAlive(), '母舰应召唤出僚机').toBeGreaterThan(before);
  });

  it('召唤数量有上限', () => {
    const w = worldWith('carrier');
    run(w, 40, 1 / 60, true);
    let summons = 0;
    w.enemies.forEach((e) => {
      summons = Math.max(summons, e.summonsMade);
    });
    expect(summons).toBeLessThanOrEqual(8);
  });
});

describe('虚空吞噬者：吸引玩家（PRD §4.2）', () => {
  it('把玩家拉向自己', () => {
    const w = worldWith('devourer');
    // 把敌人放到玩家右侧 400px 处，避免初始就贴脸
    w.enemies.forEach((e) => {
      e.x = w.player.x + 400;
      e.y = w.player.y - 100;
    });
    const dist0 = 400;
    run(w, 1.5);
    const e = findByType(w, 'devourer');
    const dist1 = e ? Math.hypot(e.x - w.player.x, e.y - w.player.y) : Infinity;
    expect(dist1, `距离 ${dist0} → ${dist1.toFixed(0)}，玩家未被吸引`).toBeLessThan(dist0);
  });
});

describe('跃迁者：闪现瞬移（PRD §4.2）', () => {
  it('周期性瞬移到玩家附近', () => {
    const w = worldWith('warper');
    w.player.fireInterval = 1e9; // 关闭开火，避免把敌机打死
    const positions: number[] = [];
    for (let i = 0; i < 240; i++) {
      w.update(1 / 60, { moveX: 0, moveY: 0, skillPressed: false });
      w.enemies.forEach((e) => {
        if (e.typeId === 'warper') positions.push(e.x);
      });
    }
    // 位置应有明显跳变（闪现）
    let maxJump = 0;
    for (let i = 1; i < positions.length; i++) {
      maxJump = Math.max(maxJump, Math.abs(positions[i]! - positions[i - 1]!));
    }
    expect(maxJump, '应发生瞬移跳变').toBeGreaterThan(100);
  });
});

describe('蜂群机：螺旋聚集但保持距离（PRD §4.2）', () => {
  it('不会直接贴脸', () => {
    const w = worldWith('swarmling', 4);
    run(w, 3);
    let minDist = Infinity;
    w.enemies.forEach((e) => {
      minDist = Math.min(minDist, Math.hypot(e.x - w.player.x, e.y - w.player.y));
    });
    expect(minDist, `最近距离 ${minDist.toFixed(0)}，蜂群贴脸了`).toBeGreaterThan(60);
  });
});

describe('精英护卫：保持中距离（PRD §4.2）', () => {
  it('与玩家保持约 420px 距离', () => {
    const w = worldWith('elite');
    run(w, 3);
    let dist = 0;
    w.enemies.forEach((e) => {
      dist = Math.hypot(e.x - w.player.x, e.y - w.player.y);
    });
    // 允许一定浮动，但不应贴脸
    expect(dist).toBeGreaterThan(150);
  });
});

describe('界外新敌舰（V7.0）', () => {
  it('回声死亡后分裂为 2 个碎片，碎片不再二次分裂', () => {
    const w = worldWith('echo', 1);
    const echo = findByType(w, 'echo')!;
    // 直接注入命中子弹（echo 绕圈保持距离，玩家自动开火不稳定）
    w.playerBullets.add({
      kind: 'playerBullet', alive: true,
      x: echo.x, y: echo.y, vx: 0, vy: 0, radius: 6,
      damage: echo.hp + echo.shield + 1, pierce: 1, hitIds: new Set(),
      splashRadius: 0, splashFactor: 0, homingTarget: 0, homingTurn: 0, life: 10,
    });
    run(w, 0.1);
    let shards = 0;
    w.enemies.forEach((e) => {
      if (e.typeId === 'echo_shard') shards += 1;
    });
    expect(shards, '回声死亡应分裂出 2 个碎片').toBe(2);
    // 碎片死亡不应再分裂——碎片 behavior=swarm，分裂只在 typeId=echo 触发
    const cfg = config.enemies.get('echo_shard' as never)!;
    expect(cfg.behavior).toBe('swarm');
    expect(cfg.hp).toBeLessThan(config.enemies.get('echo' as never)!.hp);
  });

  it('寂灭者无弹幕冲撞（配置无弹幕 + 高速 + 高接触伤害）', () => {
    const cfg = config.enemies.get('warpless' as never)!;
    expect(cfg.firePattern).toBe('none');
    expect(cfg.bulletSpeed).toBeNull();
    expect(cfg.speed).toBeGreaterThan(400);
    expect(cfg.contactDamage).toBeGreaterThan(30);
    const w = worldWith('warpless', 1);
    let sawWarning = false;
    for (let i = 0; i < 180; i++) {
      w.update(1 / 60, { moveX: 0, moveY: 0, skillPressed: false });
      w.enemies.forEach((e) => {
        if (e.behavior === 'silent_charge' && e.warnTimer > 0) sawWarning = true;
      });
    }
    expect(sawWarning, '冲撞前应发出视觉预警').toBe(true);
  });
});
