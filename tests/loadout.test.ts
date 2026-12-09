import { describe, expect, it } from 'vitest';
import { loadConfig } from '../src/config/index.ts';
import { BattleWorld } from '../src/core/battle/world.ts';
import {
  computeLoadoutStats,
  createDefaultLoadout,
  describeModuleEffect,
  findModule,
  getModificationsConfig,
  getUpgradeCost,
  validateLoadout,
} from '../src/core/ship/loadout.ts';
import type { Loadout } from '../src/core/ship/loadout.ts';

const config = loadConfig();
const falcon = config.ships.get('falcon')!;

describe('改装配置（PRD §3.3）', () => {
  it('每舰 4 个改装位', () => {
    expect(getModificationsConfig().slotsPerShip).toBe(4);
  });

  it('包含 PRD 列举的 5 类改装件', () => {
    const ids = getModificationsConfig().modules.map((m) => m.id);
    for (const required of [
      'missile_bay',
      'shield_gen',
      'thruster',
      'aim_assist',
      'drill',
    ]) {
      expect(ids, `缺少改装件 ${required}`).toContain(required);
    }
  });

  it('每个改装件都有说明、价格与效果', () => {
    for (const m of getModificationsConfig().modules) {
      expect(m.description.length).toBeGreaterThan(0);
      expect(m.price).toBeGreaterThan(0);
      expect(Object.keys(m.effect).length).toBeGreaterThan(0);
    }
  });
});

describe('升级树（PRD §3.3）', () => {
  it('最高 10 级', () => {
    expect(getModificationsConfig().upgradeTree.maxLevel).toBe(10);
  });

  it('费用与加成随等级递增', () => {
    const levels = getModificationsConfig().upgradeTree.levels;
    for (let i = 1; i < levels.length; i++) {
      expect(levels[i]!.alloyCost).toBeGreaterThan(levels[i - 1]!.alloyCost);
      expect(levels[i]!.starCoinCost).toBeGreaterThan(levels[i - 1]!.starCoinCost);
    }
  });

  it('升到下一级返回费用', () => {
    const cost = getUpgradeCost(1);
    expect(cost).not.toBeNull();
    expect(cost!.nextLevel).toBe(2);
    expect(cost!.alloy).toBeGreaterThan(0);
  });

  it('满级后无下一级', () => {
    expect(getUpgradeCost(10)).toBeNull();
  });
});

describe('改装属性合成', () => {
  it('无改装时等于基础属性', () => {
    const stats = computeLoadoutStats(falcon, createDefaultLoadout('falcon'));
    expect(stats.armor).toBe(falcon.armor);
    expect(stats.shield).toBe(falcon.shield);
    expect(stats.speed).toBe(falcon.speed);
  });

  it('升级提升装甲与伤害', () => {
    const base = computeLoadoutStats(falcon, createDefaultLoadout('falcon'));
    const upgraded = computeLoadoutStats(falcon, {
      shipId: 'falcon',
      level: 10,
      modules: [],
      escorts: [],
    });
    expect(upgraded.armor).toBeGreaterThan(base.armor);
    expect(upgraded.shield).toBeGreaterThan(base.shield);
    expect(upgraded.gunDamage).toBeGreaterThan(base.gunDamage);
  });

  it('护盾发生器提升护盾上限', () => {
    const base = computeLoadoutStats(falcon, createDefaultLoadout('falcon'));
    const modded = computeLoadoutStats(falcon, {
      shipId: 'falcon', level: 1, modules: ['shield_gen'], escorts: [],
    });
    expect(modded.shield).toBe(base.shield + 30);
  });

  it('推进器提升移速', () => {
    const base = computeLoadoutStats(falcon, createDefaultLoadout('falcon'));
    const modded = computeLoadoutStats(falcon, {
      shipId: 'falcon', level: 1, modules: ['thruster'], escorts: [],
    });
    expect(modded.speed).toBeGreaterThan(base.speed);
  });

  it('瞄准辅助提供角度偏移', () => {
    const modded = computeLoadoutStats(falcon, {
      shipId: 'falcon', level: 1, modules: ['aim_assist'], escorts: [],
    });
    expect(modded.aimAssistDegrees).toBe(15);
  });

  it('钻头提供撞击伤害', () => {
    const modded = computeLoadoutStats(falcon, {
      shipId: 'falcon', level: 1, modules: ['drill'], escorts: [],
    });
    expect(modded.ramDamage).toBe(40);
    expect(modded.ramInvincible).toBeGreaterThan(0);
  });

  it('导弹巢增加僚舰导弹', () => {
    const modded = computeLoadoutStats(falcon, {
      shipId: 'falcon', level: 1, modules: ['missile_bay'], escorts: [],
    });
    expect(modded.missileCount).toBe(1);
    expect(modded.missileDamage).toBeGreaterThan(0);
  });

  it('重型炮管提高伤害但降低射速', () => {
    const base = computeLoadoutStats(falcon, createDefaultLoadout('falcon'));
    const modded = computeLoadoutStats(falcon, {
      shipId: 'falcon', level: 1, modules: ['heavy_barrel'], escorts: [],
    });
    expect(modded.gunDamage).toBeGreaterThan(base.gunDamage);
    expect(modded.gunRate).toBeLessThan(base.gunRate);
  });

  it('射速有下限保护', () => {
    const modded = computeLoadoutStats(falcon, {
      shipId: 'falcon', level: 10, modules: ['rapid_coil', 'heavy_barrel'], escorts: [],
    });
    expect(modded.gunRate).toBeLessThanOrEqual(100);
    expect(modded.gunRate).toBeGreaterThan(0);
  });

  it('效果说明可读', () => {
    expect(describeModuleEffect('shield_gen')).toContain('护盾');
    expect(describeModuleEffect('nonexistent')).toBe('');
  });
});

describe('出战编队校验（PRD §3.4）', () => {
  const unlocked = new Set(['falcon', 'anvil']);

  it('合法编队通过', () => {
    const loadout: Loadout = {
      shipId: 'falcon', level: 3, modules: ['shield_gen'], escorts: ['anvil'],
    };
    expect(validateLoadout(loadout, unlocked).ok).toBe(true);
  });

  it('主舰未解锁被拒绝', () => {
    const loadout: Loadout = {
      shipId: 'titan', level: 1, modules: [], escorts: [],
    };
    expect(validateLoadout(loadout, unlocked).ok).toBe(false);
  });

  it('改装件超过 4 个被拒绝', () => {
    const loadout: Loadout = {
      shipId: 'falcon',
      level: 1,
      modules: ['shield_gen', 'thruster', 'aim_assist', 'drill', 'missile_bay'],
      escorts: [],
    };
    const r = validateLoadout(loadout, unlocked);
    expect(r.ok).toBe(false);
    expect(r.error).toContain('改装位');
  });

  it('僚舰超过 2 艘被拒绝', () => {
    const loadout: Loadout = {
      shipId: 'falcon', level: 1, modules: [], escorts: ['anvil', 'falcon', 'anvil'],
    };
    const r = validateLoadout(loadout, unlocked);
    expect(r.ok).toBe(false);
    expect(r.error).toContain('僚舰');
  });

  it('僚舰与主舰相同被拒绝', () => {
    const loadout: Loadout = {
      shipId: 'falcon', level: 1, modules: [], escorts: ['falcon'],
    };
    expect(validateLoadout(loadout, unlocked).ok).toBe(false);
  });

  it('不存在的改装件被拒绝', () => {
    const loadout: Loadout = {
      shipId: 'falcon', level: 1, modules: ['fake_module'], escorts: [],
    };
    expect(validateLoadout(loadout, unlocked).ok).toBe(false);
  });
});

describe('改装实际影响战斗', () => {
  function worldWith(loadout: Loadout): BattleWorld {
    const stage = config.stages.get('1-1')!;
    const diff = config.difficulty.get(stage.difficultyKey)!;
    return new BattleWorld({
      ship: falcon,
      loadout,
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
  }

  it('升级后的玩家血量更高', () => {
    const plain = worldWith(createDefaultLoadout('falcon'));
    const upgraded = worldWith({
      shipId: 'falcon', level: 10, modules: [], escorts: [],
    });
    expect(upgraded.player.maxHp).toBeGreaterThan(plain.player.maxHp);
  });

  it('改装后的射速不同', () => {
    const plain = worldWith(createDefaultLoadout('falcon'));
    const rapid = worldWith({
      shipId: 'falcon', level: 1, modules: ['rapid_coil'], escorts: [],
    });
    expect(rapid.player.fireInterval).toBeLessThan(plain.player.fireInterval);
  });
});

describe('僚舰编队（PRD §3.4）', () => {
  function worldWithEscorts(escorts: string[]): BattleWorld {
    const stage = config.stages.get('1-1')!;
    const diff = config.difficulty.get(stage.difficultyKey)!;
    return new BattleWorld({
      ship: falcon,
      loadout: { shipId: 'falcon', level: 1, modules: [], escorts },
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
  }

  it('无僚舰时不创建', () => {
    expect(worldWithEscorts([]).escorts).toHaveLength(0);
  });

  it('创建指定数量的僚舰', () => {
    expect(worldWithEscorts(['anvil']).escorts).toHaveLength(1);
    expect(worldWithEscorts(['anvil', 'anvil']).escorts).toHaveLength(2);
  });

  it('僚舰最多 4 艘（战斗层上限，超出被截断）', () => {
    expect(worldWithEscorts(['anvil', 'anvil', 'anvil']).escorts).toHaveLength(3);
    expect(worldWithEscorts(['anvil', 'anvil', 'anvil', 'anvil']).escorts).toHaveLength(4);
    expect(worldWithEscorts(['anvil', 'anvil', 'anvil', 'anvil', 'anvil']).escorts).toHaveLength(4);
  });

  it('僚舰火力按角色定位计算（V3.0 B1）', () => {
    const w = worldWithEscorts(['anvil']);
    const base = computeLoadoutStats(falcon, createDefaultLoadout('falcon'));
    // 默认角色为火力哨戒（0.65），不再是固定的 40%
    expect(w.escorts[0]!.damage).toBeCloseTo(base.gunDamage * 0.65, 2);
  });

  it('僚舰跟随主舰', () => {
    const w = worldWithEscorts(['anvil']);
    const esc = w.escorts[0]!;
    const before = { x: esc.x, y: esc.y };
    // 主舰移动
    for (let i = 0; i < 60; i++) {
      w.update(1 / 60, { moveX: 1, moveY: 0, skillPressed: false });
    }
    expect(Math.abs(esc.x - before.x)).toBeGreaterThan(10);
  });

  it('僚舰会开火', () => {
    const w = worldWithEscorts(['anvil']);
    for (let i = 0; i < 300; i++) {
      w.update(1 / 60, { moveX: 0, moveY: 0, skillPressed: false });
    }
    expect(w.playerBullets.countAlive()).toBeGreaterThan(0);
  });
});
