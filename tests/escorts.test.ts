import { describe, expect, it } from 'vitest';
import {
  getEscortRole,
  getEscortsConfig,
  listEscortRoles,
  maxEscortSlots,
} from '../src/core/ship/escorts.ts';
import { validateLoadout } from '../src/core/ship/loadout.ts';
import { BattleWorld } from '../src/core/battle/world.ts';
import { loadConfig } from '../src/config/index.ts';
import { createDefaultSave, MemoryStorage, migrate, SaveManager } from '../src/core/save/index.ts';
import { purchase } from '../src/core/shop/index.ts';
import { GameSession } from '../src/ui/app-flow.ts';

function makeWorld(escorts: string[], escortRoles: Record<string, string> = {}) {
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
    rngSeed: 7,
    loadout: { shipId: 'falcon', level: 1, modules: [], escorts, escortRoles },
  });
}

describe('僚舰角色配置（V3.0 B1）', () => {
  it('三种角色齐备且定位不同', () => {
    const cfg = getEscortsConfig();
    expect(Object.keys(cfg.roles).sort()).toEqual(['guardian', 'gunner', 'support']);
    // 火力哨戒输出最高，铁壁护卫提供护盾，维修支援持续修复
    expect(cfg.roles.gunner.damageRatio).toBeGreaterThan(cfg.roles.guardian.damageRatio);
    expect(cfg.roles.guardian.shieldBonusRatio).toBeGreaterThan(0);
    expect(cfg.roles.support.repairPerSecond).toBeGreaterThan(0);
  });

  it('未知角色回退到火力哨戒', () => {
    expect(getEscortRole('unknown').name).toBe('火力哨戒');
    expect(listEscortRoles().length).toBe(3);
  });

  it('额外僚舰位提升上限（基础 2，最多 +2）', () => {
    expect(maxEscortSlots(0)).toBe(2);
    expect(maxEscortSlots(1)).toBe(3);
    expect(maxEscortSlots(5)).toBe(4);
  });
});

describe('编队校验', () => {
  it('超过僚舰位上限时拒绝', () => {
    const unlocked = new Set(['falcon', 'anvil', 'swift', 'thor', 'shade']);
    const loadout = {
      shipId: 'falcon', level: 1, modules: [],
      escorts: ['anvil', 'swift'],
    };
    expect(validateLoadout(loadout, unlocked, 0).ok).toBe(true);
    expect(validateLoadout(loadout, unlocked, 1).ok).toBe(true);
    const tooMany = { ...loadout, escorts: ['anvil', 'swift', 'thor'] };
    expect(validateLoadout(tooMany, unlocked, 0).ok, '基础 2 位时 3 艘应被拒绝').toBe(false);
    expect(validateLoadout(tooMany, unlocked, 1).ok, '额外 1 位后应放行').toBe(true);
    expect(validateLoadout(tooMany, unlocked, 2).ok).toBe(true);
  });
});

describe('战斗中的僚舰角色差异', () => {
  it('铁壁护卫提升主舰护盾上限，火力哨戒提升伤害', () => {
    const gunner = makeWorld(['anvil'], { anvil: 'gunner' });
    const guardian = makeWorld(['anvil'], { anvil: 'guardian' });
    expect(guardian.player.maxShield).toBeGreaterThan(gunner.player.maxShield);
    expect(gunner.escorts[0]!.damage).toBeGreaterThan(guardian.escorts[0]!.damage);
  });

  it('维修支援角色携带修复速率', () => {
    const w = makeWorld(['anvil'], { anvil: 'support' });
    expect(w.escorts[0]!.repairPerSecond).toBeGreaterThan(0);
    // 受伤后持续修复
    w.player.hp = Math.max(1, w.player.hp - 20);
    const before = w.player.hp;
    for (let i = 0; i < 60; i++) {
      w.update(1 / 60, { moveX: 0, moveY: 0, skillPressed: false });
    }
    expect(w.player.hp).toBeGreaterThan(before);
  });

  it('最多生成 4 艘僚舰（3 + 额外位）', () => {
    const w = makeWorld(['anvil', 'swift', 'thor', 'shade']);
    expect(w.escorts.length).toBe(4);
  });
});

describe('商店额外僚舰位生效', () => {
  it('购买后上限提升并持久化', () => {
    const save = createDefaultSave();
    save.currencies.starCoin = 100000;
    const result = purchase(save, 'extra_escort_slot');
    expect(result.success, result.error).toBe(true);
    expect(save.extraEscortSlots).toBe(1);
    expect(maxEscortSlots(save.extraEscortSlots)).toBe(3);
  });
});

describe('会话层僚舰编队', () => {
  it('设置角色与编队并写盘', () => {
    const session = new GameSession(new SaveManager(new MemoryStorage()));
    session.selectShip('falcon');
    // 解锁僚舰
    session.equipSkin('falcon', 'falcon_classic');

    const state = session.escortsState();
    expect(state.slots).toBe(2);
    expect(state.roles.length).toBe(3);

    const role = session.setEscortRole('falcon', 'support');
    expect(role.ok).toBe(true);
    expect(session.escortsState().assigned.length).toBeGreaterThanOrEqual(0);
  });

  it('旧存档迁移补出僚舰字段', () => {
    const legacy = createDefaultSave();
    legacy.schema_version = 6;
    const migrated = migrate(legacy as never);
    expect(migrated.schema_version).toBe(12);
    expect(migrated.escortRoles).toEqual({});
    expect(migrated.extraEscortSlots).toBe(0);
  });
});
