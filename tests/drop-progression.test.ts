import { describe, expect, it } from 'vitest';
import {
  getDropProgressionConfig,
  pityLimit,
  rareDropChance,
  regionDropBonus,
} from '../src/core/stage/drop-progression.ts';
import { BattleWorld } from '../src/core/battle/world.ts';
import type { Enemy } from '../src/core/battle/entities.ts';
import { loadConfig } from '../src/config/index.ts';
import { createDefaultSave, MemoryStorage, migrate, SaveManager } from '../src/core/save/index.ts';

function makeWorld(region: string, pity: Record<string, number>): BattleWorld {
  const config = loadConfig();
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
    rngSeed: 42,
    region,
    dropPity: pity,
  });
}

/** 造一只普通敌舰（仅 spawnDrops 用到位置与精英标记） */
function normalEnemy(): Enemy {
  return {
    kind: 'enemy', alive: true, id: 999001, typeId: 'drone',
    x: 500, y: 500, hp: 1, maxHp: 1, shield: 0, radius: 12,
    speed: 0, pathT: 0, pathKind: 'straight',
    pathStart: { x: 500, y: 500 }, pathEnd: { x: 500, y: 500 },
    vx: 0, vy: 0, fireTimer: 0, fireInterval: 1, fireCount: 0,
    firePattern: 'none', bulletSpeed: 0, bulletDamage: 0, contactDamage: 0,
    behavior: 'none', behaviorTimer: 0, behaviorPhase: 0, summonsMade: 0,
    stealth: false, stealthTimer: 0, warnTimer: 0, warnDuration: 0,
    score: 100, elite: false, phase: 0, phaseThresholds: [], bossId: null,
    invincibleTimer: 0, summonTimer: 0, gateSegment: -1, lifetime: 0, maxLifetime: 300,
  };
}

describe('掉落分级配置（V3.0 A2）', () => {
  it('星区加成由太阳系到深空递增', () => {
    const cfg = getDropProgressionConfig();
    expect(cfg.regionBonus.solar!).toBe(0);
    expect(cfg.regionBonus.near!).toBeGreaterThan(cfg.regionBonus.solar!);
    expect(cfg.regionBonus.galaxy!).toBeGreaterThan(cfg.regionBonus.near!);
    expect(cfg.regionBonus.void!).toBeGreaterThan(cfg.regionBonus.galaxy!);
  });

  it('未知星区回退为 0 加成', () => {
    expect(regionDropBonus('unknown')).toBe(0);
  });
});

describe('稀有掉落保底', () => {
  it('概率随连续未掉落次数递增并在上限封顶', () => {
    const base = rareDropChance('skin_shard', 0);
    expect(base).toBeCloseTo(0.03);
    expect(rareDropChance('skin_shard', 10)).toBeGreaterThan(base);
    const limit = pityLimit('skin_shard');
    expect(rareDropChance('skin_shard', limit)).toBeCloseTo(
      rareDropChance('skin_shard', limit * 10),
    );
    expect(rareDropChance('skin_shard', limit)).toBeLessThanOrEqual(1);
  });

  it('未知稀有物品概率为 0', () => {
    expect(rareDropChance('unknown_item', 100)).toBe(0);
  });

  it('战斗掉落会累积保底计数并跨世界读取', () => {
    const pity = { skin_shard: 0 };
    const w = makeWorld('void', pity);
    // 直接触发一次普通敌舰掉落判定（避免依赖击杀流程）
    (w as unknown as { spawnDrops(e: Enemy): void }).spawnDrops(normalEnemy());
    const state = w.dropPityState;
    const v = state['skin_shard'];
    expect(v === 0 || v === 1, `保底计数应被重置或 +1，实际 ${v}`).toBe(true);

    // 新世界读取同一计数对象，验证跨关持久化入口
    const w2 = makeWorld('void', state);
    expect(w2.dropPityState['skin_shard']).toBe(v);
  });
});

describe('存档中的保底计数', () => {
  it('新存档为空对象，旧档迁移后补空对象', () => {
    const manager = new SaveManager(new MemoryStorage());
    expect(manager.snapshot.dropPity).toEqual({});

    const legacy = createDefaultSave();
    legacy.schema_version = 4;
    const migrated = migrate(legacy as never);
    expect(migrated.schema_version).toBe(10);
    expect(migrated.dropPity).toEqual({});
  });
});
